#import "RCTBackgroundSyncScheduler.h"
#import <React-RCTAppDelegate/RCTDefaultReactNativeFactoryDelegate.h>
#import "TripDeck-Swift.h"

using namespace facebook::react;

@implementation RCTBackgroundSyncScheduler

RCT_EXPORT_MODULE(BackgroundSyncScheduler)

+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

- (instancetype)init
{
  self = [super init];
  if (self) {
    __weak RCTBackgroundSyncScheduler *weakSelf = self;
    TripDeckBackgroundSyncScheduler.shared.onSyncRequested = ^(NSString *requestId) {
      [weakSelf emitOnSyncRequested:@{ @"requestId": requestId }];
    };
    TripDeckBackgroundSyncScheduler.shared.onSyncExpired = ^(NSString *requestId) {
      [weakSelf emitOnSyncExpired:@{ @"requestId": requestId }];
    };
  }
  return self;
}

- (void)isAvailable:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  resolve(@(TripDeckBackgroundSyncScheduler.shared.isAvailable));
}

- (void)schedule:(RCTPromiseResolveBlock)resolve
          reject:(RCTPromiseRejectBlock)reject
{
  [TripDeckBackgroundSyncScheduler.shared schedule:^(NSError *error) {
    if (error) {
      reject(@"schedule_failed", @"Could not schedule background sync", error);
    } else {
      resolve(nil);
    }
  }];
}

- (void)cancel:(RCTPromiseResolveBlock)resolve
        reject:(RCTPromiseRejectBlock)reject
{
  [TripDeckBackgroundSyncScheduler.shared cancel];
  resolve(nil);
}

- (void)getPendingRequest:(RCTPromiseResolveBlock)resolve
                   reject:(RCTPromiseRejectBlock)reject
{
  NSString *requestId = TripDeckBackgroundSyncScheduler.shared.pendingRequestIdentifier;
  resolve(requestId ? @{ @"requestId": requestId } : nil);
}

- (void)complete:(NSString *)requestId succeeded:(BOOL)succeeded
{
  [TripDeckBackgroundSyncScheduler.shared complete:requestId succeeded:succeeded];
}

- (std::shared_ptr<TurboModule>)getTurboModule:
    (const ObjCTurboModule::InitParams &)params
{
  return std::make_shared<NativeBackgroundSyncSchedulerSpecJSI>(params);
}

@end
