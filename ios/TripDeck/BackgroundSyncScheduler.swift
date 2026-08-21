import BackgroundTasks
import Foundation

@objc(TripDeckBackgroundSyncScheduler)
final class BackgroundSyncScheduler: NSObject {
  @objc static let shared = BackgroundSyncScheduler()

  @objc var onSyncRequested: ((String) -> Void)?
  @objc var onSyncExpired: ((String) -> Void)?

  private let taskIdentifier = "com.tripdeck.mobile.saved-trip-refresh"
  private var activeTask: BGAppRefreshTask?
  private var activeRequestIdentifier: String?
  private var registered = false

  @objc func register() {
    guard !registered else {
      return
    }

    registered = BGTaskScheduler.shared.register(
      forTaskWithIdentifier: taskIdentifier,
      using: .main
    ) { [weak self] task in
      guard
        let self,
        let refreshTask = task as? BGAppRefreshTask
      else {
        task.setTaskCompleted(success: false)
        return
      }

      self.handle(refreshTask)
    }
  }

  @objc func isAvailable() -> Bool {
    registered
  }

  @objc func schedule(_ completion: @escaping (NSError?) -> Void) {
    BGTaskScheduler.shared.getPendingTaskRequests { [weak self] requests in
      guard let self else {
        completion(nil)
        return
      }

      if requests.contains(where: { $0.identifier == self.taskIdentifier }) {
        completion(nil)
        return
      }

      let request = BGAppRefreshTaskRequest(identifier: self.taskIdentifier)
      request.earliestBeginDate = Date(timeIntervalSinceNow: 6 * 60 * 60)

      do {
        try BGTaskScheduler.shared.submit(request)
        completion(nil)
      } catch {
        completion(error as NSError)
      }
    }
  }

  @objc func cancel() {
    BGTaskScheduler.shared.cancel(taskRequestWithIdentifier: taskIdentifier)
  }

  @objc func pendingRequestIdentifier() -> String? {
    activeRequestIdentifier
  }

  @objc func complete(_ requestIdentifier: String, succeeded: Bool) {
    guard requestIdentifier == activeRequestIdentifier else {
      return
    }

    activeTask?.expirationHandler = nil
    activeTask?.setTaskCompleted(success: succeeded)
    activeTask = nil
    activeRequestIdentifier = nil
  }

  private func handle(_ task: BGAppRefreshTask) {
    let requestIdentifier = UUID().uuidString
    activeTask = task
    activeRequestIdentifier = requestIdentifier

    task.expirationHandler = { [weak self] in
      DispatchQueue.main.async {
        guard
          let self,
          self.activeRequestIdentifier == requestIdentifier
        else {
          return
        }

        self.onSyncExpired?(requestIdentifier)
        self.complete(requestIdentifier, succeeded: false)
      }
    }

    schedule { _ in }
    onSyncRequested?(requestIdentifier)
  }
}
