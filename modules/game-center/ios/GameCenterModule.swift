import ExpoModulesCore
import GameKit

public class GameCenterModule: Module {
  private let closer = DashboardCloser()
  private var waiting: [Promise] = []

  public func definition() -> ModuleDefinition {
    Name("GameCenter")

    // True when the player is signed in. Apple shows its own sign-in screen when it is needed.
    AsyncFunction("signIn") { (promise: Promise) in
      if GKLocalPlayer.local.isAuthenticated {
        promise.resolve(true)
        return
      }
      self.waiting.append(promise)
      GKLocalPlayer.local.authenticateHandler = { [weak self] signInScreen, _ in
        guard let self else { return }
        // Apple calls this again when the player closes the sign-in screen.
        if let signInScreen, let screen = self.appContext?.utilities?.currentViewController() {
          screen.present(signInScreen, animated: true)
          return
        }
        let isSignedIn = GKLocalPlayer.local.isAuthenticated
        self.waiting.forEach { $0.resolve(isSignedIn) }
        self.waiting = []
      }
    }.runOnQueue(.main)

    Function("isSignedIn") { () -> Bool in
      GKLocalPlayer.local.isAuthenticated
    }

    // Game Center keeps the best score by itself, so sending an old one again does no harm.
    AsyncFunction("submitScore") { (leaderboardId: String, score: Int) in
      try await GKLeaderboard.submitScore(score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [leaderboardId])
    }

    AsyncFunction("unlockAchievements") { (ids: [String]) in
      let achievements = ids.map { id -> GKAchievement in
        let achievement = GKAchievement(identifier: id)
        achievement.percentComplete = 100
        achievement.showsCompletionBanner = true
        return achievement
      }
      try await GKAchievement.report(achievements)
    }

    AsyncFunction("showLeaderboards") { (leaderboardId: String?) in
      let dashboard = leaderboardId.map {
        GKGameCenterViewController(leaderboardID: $0, playerScope: .global, timeScope: .today)
      } ?? GKGameCenterViewController(state: .leaderboards)
      dashboard.gameCenterDelegate = self.closer
      self.appContext?.utilities?.currentViewController()?.present(dashboard, animated: true)
    }.runOnQueue(.main)
  }
}

private class DashboardCloser: NSObject, GKGameCenterControllerDelegate {
  func gameCenterViewControllerDidFinish(_ dashboard: GKGameCenterViewController) {
    dashboard.dismiss(animated: true)
  }
}
