// CodaLyricsTweak — 专辑页两行歌词 + 左右滑切歌（注入 dylib）
// 左滑下一首，右滑上一首。歌词按歌名+歌手从网易云公开接口匹配。
#import <UIKit/UIKit.h>
#import <MediaPlayer/MediaPlayer.h>
#import <objc/runtime.h>

static UILabel *gLine1, *gLine2;
static UIView *gOverlay;
static NSString *gCurKey;
static NSArray *gLyrics; // @[ @[time, text], ... ]
static BOOL gFetching;
static UIPanGestureRecognizer *gPan;
static BOOL gSwipeFired;

static UIWindow *KeyWindow(void) {
    for (UIWindow *w in UIApplication.sharedApplication.windows)
        if (w.isKeyWindow) return w;
    return UIApplication.sharedApplication.windows.firstObject;
}

// 是否在播放页：有正在播放信息，且找不到可见的 tab bar（播放页全屏覆盖）
static BOOL OnPlayerPage(void) {
    NSDictionary *info = [MPNowPlayingInfoCenter defaultCenter].nowPlayingInfo;
    if (!info[MPMediaItemPropertyTitle]) return NO;
    UIWindow *win = KeyWindow();
    if (!win) return NO;
    // 递归找可见 UITabBar
    NSMutableArray *stack = [NSMutableArray arrayWithObject:win];
    while (stack.count) {
        UIView *v = stack.lastObject; [stack removeLastObject];
        if ([v isKindOfClass:[UITabBar class]] && !v.hidden && v.alpha > 0.05 &&
            v.frame.size.height > 10 && v.window == win) {
            CGRect r = [v convertRect:v.bounds toView:win];
            if (r.origin.y < win.bounds.size.height - 10) return NO; // tab bar 可见 -> 不在播放页
        }
        [stack addObjectsFromArray:v.subviews];
    }
    return YES;
}

static void CollectButtons(UIView *v, NSMutableArray *out) {
    if ([v isKindOfClass:[UIButton class]] || v.accessibilityTraits & UIAccessibilityTraitButton)
        [out addObject:v];
    for (UIView *s in v.subviews) CollectButtons(s, out);
}

// 点播放页上的上一首/下一首按钮（按无障碍标签找，找不到按位置猜：播放键两侧）
static BOOL TapTrackButton(BOOL next) {
    UIWindow *win = KeyWindow();
    NSMutableArray *btns = [NSMutableArray array];
    CollectButtons(win, btns);
    NSArray *keys = next ? @[@"下一", @"next", @"Next", @"forward"]
                         : @[@"上一", @"prev", @"Prev", @"backward", @"previous"];
    for (UIView *b in btns) {
        NSString *label = b.accessibilityLabel ?: @"";
        for (NSString *k in keys)
            if ([label containsString:k]) {
                if ([b isKindOfClass:[UIControl class]])
                    [(UIControl *)b sendActionsForControlEvents:UIControlEventTouchUpInside];
                else
                    [b accessibilityActivate];
                return YES;
            }
    }
    // 位置猜测：屏幕下半部、横向排列的三个按钮，中间是播放，两侧切歌
    NSMutableArray *cands = [NSMutableArray array];
    for (UIView *b in btns) {
        CGRect r = [b convertRect:b.bounds toView:win];
        if (r.origin.y > win.bounds.size.height * 0.7 && r.size.width > 20 && r.size.width < 90)
            [cands addObject:b];
    }
    [cands sortUsingComparator:^NSComparisonResult(UIView *a, UIView *b) {
        CGFloat ax = [a convertRect:a.bounds toView:win].origin.x;
        CGFloat bx = [b convertRect:b.bounds toView:win].origin.x;
        return ax < bx ? NSOrderedAscending : NSOrderedDescending;
    }];
    if (cands.count >= 3) {
        UIView *target = next ? cands[cands.count - 1] : cands[0];
        // 最左/最右可能是随机/循环，取倒数第二/第二更稳妥当按钮数>=5
        if (cands.count >= 5) target = next ? cands[cands.count - 2] : cands[1];
        if ([target isKindOfClass:[UIControl class]])
            [(UIControl *)target sendActionsForControlEvents:UIControlEventTouchUpInside];
        else
            [target accessibilityActivate];
        return YES;
    }
    return NO;
}

@interface CodaLyricsManager : NSObject <UIGestureRecognizerDelegate>
@end
@implementation CodaLyricsManager
- (BOOL)gestureRecognizer:(UIGestureRecognizer *)g
    shouldRecognizeSimultaneouslyWithGestureRecognizer:(UIGestureRecognizer *)o { return YES; }
- (void)handlePan:(UIPanGestureRecognizer *)pan {
    if (!OnPlayerPage()) return;
    CGPoint t = [pan translationInView:pan.view];
    if (pan.state == UIGestureRecognizerStateChanged && !gSwipeFired &&
        fabs(t.x) > 70 && fabs(t.x) > fabs(t.y) * 1.5) {
        gSwipeFired = YES;
        UIImpactFeedbackGenerator *gen =
            [[UIImpactFeedbackGenerator alloc] initWithStyle:UIImpactFeedbackStyleLight];
        [gen impactOccurred];
        TapTrackButton(t.x < 0); // 左滑下一首，右滑上一首
    }
    if (pan.state == UIGestureRecognizerStateEnded ||
        pan.state == UIGestureRecognizerStateCancelled) gSwipeFired = NO;
}
@end
static CodaLyricsManager *gMgr;

static void EnsureOverlay(void) {
    UIWindow *win = KeyWindow();
    if (!win) return;
    if (!gOverlay) {
        gOverlay = [[UIView alloc] init];
        gOverlay.userInteractionEnabled = NO;
        gOverlay.backgroundColor = UIColor.clearColor;
        gLine1 = [[UILabel alloc] init];
        gLine1.font = [UIFont systemFontOfSize:17 weight:UIFontWeightSemibold];
        gLine1.textColor = UIColor.whiteColor;
        gLine1.textAlignment = NSTextAlignmentCenter;
        gLine1.numberOfLines = 1;
        gLine1.shadowColor = [UIColor.blackColor colorWithAlphaComponent:0.6];
        gLine1.shadowOffset = CGSizeMake(0, 1);
        gLine2 = [[UILabel alloc] init];
        gLine2.font = [UIFont systemFontOfSize:14];
        gLine2.textColor = [UIColor.whiteColor colorWithAlphaComponent:0.55];
        gLine2.textAlignment = NSTextAlignmentCenter;
        gLine2.numberOfLines = 1;
        gLine2.shadowColor = [UIColor.blackColor colorWithAlphaComponent:0.6];
        gLine2.shadowOffset = CGSizeMake(0, 1);
        [gOverlay addSubview:gLine1];
        [gOverlay addSubview:gLine2];
    }
    if (gOverlay.superview != win) [win addSubview:gOverlay];
    CGFloat W = win.bounds.size.width, H = win.bounds.size.height;
    gOverlay.frame = CGRectMake(24, H * 0.60, W - 48, 56);
    gLine1.frame = CGRectMake(0, 0, W - 48, 26);
    gLine2.frame = CGRectMake(0, 30, W - 48, 22);
    [win bringSubviewToFront:gOverlay];
    if (!gPan) {
        gPan = [[UIPanGestureRecognizer alloc] initWithTarget:gMgr action:@selector(handlePan:)];
        gPan.delegate = gMgr;
        gPan.cancelsTouchesInView = NO;
    }
    if (gPan.view != win) [win addGestureRecognizer:gPan];
}

static NSArray *ParseLRC(NSString *lrc) {
    NSMutableArray *out = [NSMutableArray array];
    NSRegularExpression *re = [NSRegularExpression
        regularExpressionWithPattern:@"\\[(\\d+):(\\d+(?:\\.\\d+)?)\\](.*)" options:0 error:nil];
    for (NSString *line in [lrc componentsSeparatedByString:@"\n"]) {
        NSTextCheckingResult *m = [re firstMatchInString:line options:0
                                                   range:NSMakeRange(0, line.length)];
        if (!m) continue;
        double t = [line substringWithRange:[m rangeAtIndex:1]].doubleValue * 60 +
                   [line substringWithRange:[m rangeAtIndex:2]].doubleValue;
        NSString *text = [[line substringWithRange:[m rangeAtIndex:3]]
            stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        if (text.length) [out addObject:@[@(t), text]];
    }
    [out sortUsingComparator:^NSComparisonResult(NSArray *a, NSArray *b) {
        return [a[0] compare:b[0]];
    }];
    return out;
}

static void FetchLyrics(NSString *title, NSString *artist, NSString *key) {
    if (gFetching) return;
    gFetching = YES;
    NSString *q = [NSString stringWithFormat:@"%@ %@", title, artist ?: @""];
    NSString *body = [NSString stringWithFormat:@"s=%@&type=1&limit=5&offset=0",
        [q stringByAddingPercentEncodingWithAllowedCharacters:
            NSCharacterSet.URLQueryAllowedCharacterSet]];
    NSMutableURLRequest *req = [NSMutableURLRequest requestWithURL:
        [NSURL URLWithString:@"https://music.163.com/api/search/get/web?csrf_token="]];
    req.HTTPMethod = @"POST";
    req.HTTPBody = [body dataUsingEncoding:NSUTF8StringEncoding];
    [req setValue:@"application/x-www-form-urlencoded" forHTTPHeaderField:@"Content-Type"];
    [req setValue:@"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" forHTTPHeaderField:@"User-Agent"];
    [req setValue:@"https://music.163.com/" forHTTPHeaderField:@"Referer"];
    [[[NSURLSession sharedSession] dataTaskWithRequest:req
        completionHandler:^(NSData *data, NSURLResponse *resp, NSError *err) {
        id songId = nil;
        if (data) {
            NSDictionary *j = [NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
            NSArray *songs = j[@"result"][@"songs"];
            if (songs.count) songId = songs[0][@"id"];
        }
        if (!songId) { gFetching = NO; return; }
        NSString *url = [NSString stringWithFormat:
            @"https://music.163.com/api/song/lyric?id=%@&lv=1&kv=1&tv=-1", songId];
        NSMutableURLRequest *r2 = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:url]];
        [r2 setValue:@"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" forHTTPHeaderField:@"User-Agent"];
        [r2 setValue:@"https://music.163.com/" forHTTPHeaderField:@"Referer"];
        [[[NSURLSession sharedSession] dataTaskWithRequest:r2
            completionHandler:^(NSData *d2, NSURLResponse *resp2, NSError *err2) {
            gFetching = NO;
            if (!d2) return;
            NSDictionary *j2 = [NSJSONSerialization JSONObjectWithData:d2 options:0 error:nil];
            NSString *lrc = j2[@"lrc"][@"lyric"];
            if (![lrc isKindOfClass:[NSString class]]) return;
            dispatch_async(dispatch_get_main_queue(), ^{
                if ([gCurKey isEqualToString:key]) gLyrics = ParseLRC(lrc);
            });
        }] resume];
    }] resume];
}

static void Tick(void) {
    if (!OnPlayerPage()) { gOverlay.hidden = YES; return; }
    EnsureOverlay();
    gOverlay.hidden = NO;
    NSDictionary *info = [MPNowPlayingInfoCenter defaultCenter].nowPlayingInfo;
    NSString *title = info[MPMediaItemPropertyTitle];
    NSString *artist = info[MPMediaItemPropertyArtist];
    NSString *key = [NSString stringWithFormat:@"%@|%@", title, artist];
    if (![key isEqualToString:gCurKey]) {
        gCurKey = key; gLyrics = nil;
        gLine1.text = title; gLine2.text = artist;
        FetchLyrics(title, artist, key);
        return;
    }
    if (!gLyrics.count) return;
    double elapsed = [info[MPNowPlayingInfoPropertyElapsedPlaybackTime] doubleValue];
    double rate = [info[MPNowPlayingInfoPropertyPlaybackRate] doubleValue];
    NSDate *ts = info[MPNowPlayingInfoPropertyDefaultPlaybackRate] ? nil : nil;
    (void)ts;
    // nowPlayingInfo 的 elapsed 是上次更新时的值，用速率粗略推进（误差由 0.5s tick 修正）
    static double lastElapsed, lastWall;
    double wall = CACurrentMediaTime();
    if (elapsed != lastElapsed) { lastElapsed = elapsed; lastWall = wall; }
    double pos = elapsed + (rate > 0 ? (wall - lastWall) * rate : 0);
    NSInteger idx = -1;
    for (NSInteger i = 0; i < (NSInteger)gLyrics.count; i++) {
        if ([gLyrics[i][0] doubleValue] <= pos) idx = i; else break;
    }
    if (idx >= 0) {
        gLine1.text = gLyrics[idx][1];
        gLine2.text = idx + 1 < (NSInteger)gLyrics.count ? gLyrics[idx + 1][1] : @"";
    }
}

__attribute__((constructor)) static void CodaLyricsInit(void) {
    @autoreleasepool {
        NSString *exe = NSProcessInfo.processInfo.arguments.firstObject.lastPathComponent;
        if (![exe containsString:@"Coda"]) return;
        gMgr = [[CodaLyricsManager alloc] init];
        dispatch_async(dispatch_get_main_queue(), ^{
            [NSTimer scheduledTimerWithTimeInterval:0.5 repeats:YES
                block:^(NSTimer *t) { Tick(); }];
        });
    }
}
