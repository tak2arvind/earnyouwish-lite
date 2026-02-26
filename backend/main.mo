import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import Random "mo:core/Random";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Time "mo:core/Time";
import AccessControl "authorization/access-control";
import InviteLinksModule "invite-links/invite-links-module";
import MixinAuthorization "authorization/MixinAuthorization";
import OutCall "http-outcalls/outcall";
import Migration "migration";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  let inviteState = InviteLinksModule.initState();
  var nextInviteN = 0;
  var taskCounter = 1;
  var rewardCounter = 1;
  var claimCounter = 1;
  let inviteCodeIndex = Map.empty<Text, Principal>();

  type Family = {
    parent : Principal;
    inviteCode : Text;
  };

  type Child = {
    principal : Principal;
    displayName : Text;
    starBalance : Nat;
  };

  type TaskStatus = {
    #Open;
    #Submitted;
    #Approved;
    #Rejected;
  };

  module TaskStatus {
    public func compareByConstructor(lhs : TaskStatus, rhs : TaskStatus) : Order.Order {
      let rank = func(status : TaskStatus) : Nat {
        switch (status) {
          case (#Open) { 0 };
          case (#Submitted) { 1 };
          case (#Approved) { 2 };
          case (#Rejected) { 3 };
        };
      };
      Nat.compare(rank(lhs), rank(rhs));
    };
  };

  type Task = {
    id : Text;
    title : Text;
    starReward : Nat;
    assignedChild : Principal;
    status : TaskStatus;
  };

  module Task {
    public func compareByStatus(task1 : Task, task2 : Task) : Order.Order {
      TaskStatus.compareByConstructor(task1.status, task2.status);
    };
  };

  public type RewardType = {
    #watchYouTube;
    #watchNetflix;
    #playRoblox;
  };

  module RewardType {
    public func compare(lhs : RewardType, rhs : RewardType) : Order.Order {
      let toNat = func(rt : RewardType) : Nat {
        switch (rt) {
          case (#watchYouTube) { 0 };
          case (#watchNetflix) { 1 };
          case (#playRoblox) { 2 };
        };
      };
      Nat.compare(toNat(lhs), toNat(rhs));
    };
  };

  public type RewardDomainMapping = {
    rewardType : RewardType;
    domains : [Text];
  };

  public type Reward = {
    id : Text;
    title : Text;
    starPrice : Nat;
    rewardType : RewardType;
    domainsToUnblock : ?[Text];
    durationSeconds : ?Nat;
  };

  type RewardClaimStatus = {
    #Pending;
    #Approved;
    #Rejected;
    #Active;
    #Expired;
  };

  type RewardClaim = {
    id : Text;
    child : Principal;
    reward : Text;
    status : RewardClaimStatus;
    startTime : ?Time.Time;
    endTime : ?Time.Time;
  };

  public type UserProfile = {
    displayName : Text;
  };

  public type Wish = {
    wishId : Nat;
    childPrincipal : Principal;
    childName : Text;
    title : Text;
    price : Nat;
    status : WishStatus;
  };

  public type WishStatus = {
    #Pending;
    #Approved;
    #Rejected;
  };

  type NextDNSCredentials = {
    profileId : Text;
    apiKey : Text;
  };

  type PrincipalText = Text;

  var family : ?Family = null;
  let children = Map.empty<Principal, Child>();
  let tasks = Map.empty<Text, Task>();
  let rewards = Map.empty<Text, Reward>();
  let rewardClaims = Map.empty<Text, RewardClaim>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let wishes = Map.empty<Nat, Wish>();
  let nextDNSCredentials = Map.empty<PrincipalText, NextDNSCredentials>();
  let rewardTypeDomains = Map.empty<RewardType, [Text]>();
  var wishCounter = 1;

  func findChild(childId : Principal) : Child {
    let child = children.get(childId);
    switch (child) {
      case (null) { Runtime.trap("Child not found") };
      case (?c) { c };
    };
  };

  func updateChild(child : Child) {
    children.add(child.principal, child);
  };

  func padTo6(n : Nat) : Text {
    let numStr = n.toText();
    if (numStr.size() >= 6) {
      return numStr;
    };
    let zeros = Array.tabulate(6 - numStr.size(), func(_) { 0 }).toText();
    zeros # numStr;
  };

  // Invite Links System (Prefab Component)
  func generateNumericCode() : async Text {
    let crypto = Random.crypto();
    let num = await* (crypto.natRange(100_000, 1_000_001));
    num.toText();
  };

  public shared ({ caller }) func generateInviteCode() : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can generate invite codes");
    };
    let code = await generateNumericCode();
    try {
      InviteLinksModule.generateInviteCode(inviteState, code);
    } catch (e) {
      Runtime.trap("Failed to generate invite code");
    };
    code;
  };

  public shared ({ caller }) func submitRSVP(name : Text, attending : Bool, inviteCode : Text) : async () {
    try {
      InviteLinksModule.submitRSVP(inviteState, name, attending, inviteCode);
    } catch (e) {
      Runtime.trap("Failed to submit RSVP");
    };
  };

  public query ({ caller }) func getAllRSVPs() : async [InviteLinksModule.RSVP] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view RSVPs");
    };
    InviteLinksModule.getAllRSVPs(inviteState);
  };

  public query ({ caller }) func getInviteCodes() : async [InviteLinksModule.InviteCode] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view invite codes");
    };
    InviteLinksModule.getInviteCodes(inviteState);
  };

  // User Profile Endpoints (Required by Frontend)
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can get their profile");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can save their profile");
    };
    userProfiles.add(caller, profile);
  };

  // Family Management
  public shared ({ caller }) func createFamily() : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can create a family");
    };
    switch (family) {
      case (?_) { Runtime.trap("Family already exists") };
      case (null) {
        let inviteCode = await generateNumericCode();
        inviteCodeIndex.add(inviteCode, caller);
        family := ?{
          parent = caller;
          inviteCode;
        };
        inviteCode;
      };
    };
  };

  public shared ({ caller }) func joinFamily(inviteCode : Text, displayName : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can join a family");
    };

    let parent = switch (inviteCodeIndex.get(inviteCode)) {
      case (null) { Runtime.trap("Invalid invite code") };
      case (?parent) { parent };
    };

    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent == caller) {
          Runtime.trap("Already registered as parent");
        };
        if (children.containsKey(caller)) {
          Runtime.trap("Already a child");
        };

        children.add(
          caller,
          {
            principal = caller;
            displayName;
            starBalance = 0;
          },
        );

        inviteCodeIndex.remove(inviteCode);

        let newInviteCode = await generateNumericCode();
        inviteCodeIndex.add(newInviteCode, parent);

        family := ?{
          parent;
          inviteCode = newInviteCode;
        };
      };
    };
  };

  // Task Management
  public shared ({ caller }) func createTask(title : Text, starReward : Nat, assignedChild : Principal) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can create tasks");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can create tasks");
        };
        let taskId = "T" # taskCounter.toText();
        taskCounter += 1;
        tasks.add(
          taskId,
          {
            id = taskId;
            title;
            starReward;
            assignedChild;
            status = #Open;
          },
        );
        taskId;
      };
    };
  };

  public shared ({ caller }) func submitTask(taskId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can submit tasks");
    };
    let task = switch (tasks.get(taskId)) {
      case (null) { Runtime.trap("Task not found") };
      case (?task) { task };
    };
    if (task.assignedChild != caller) {
      Runtime.trap("Only assigned child can submit task");
    };
    let updatedTask = {
      id = task.id;
      title = task.title;
      starReward = task.starReward;
      assignedChild = task.assignedChild;
      status = #Submitted;
    };
    tasks.add(taskId, updatedTask);
  };

  public shared ({ caller }) func approveTask(taskId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can approve tasks");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can approve tasks");
        };
        let task = switch (tasks.get(taskId)) {
          case (null) { Runtime.trap("Task not found") };
          case (?task) { task };
        };
        let updatedTask = {
          id = task.id;
          title = task.title;
          starReward = task.starReward;
          assignedChild = task.assignedChild;
          status = #Approved;
        };
        tasks.add(taskId, updatedTask);
        let child = switch (children.get(task.assignedChild)) {
          case (null) { Runtime.trap("Child not found") };
          case (?child) { child };
        };
        children.add(
          task.assignedChild,
          {
            principal = child.principal;
            displayName = child.displayName;
            starBalance = child.starBalance + task.starReward;
          },
        );
      };
    };
  };

  public shared ({ caller }) func rejectTask(taskId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can reject tasks");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can reject tasks");
        };
        let task = switch (tasks.get(taskId)) {
          case (null) { Runtime.trap("Task not found") };
          case (?task) { task };
        };
        let updatedTask = {
          id = task.id;
          title = task.title;
          starReward = task.starReward;
          assignedChild = task.assignedChild;
          status = #Rejected;
        };
        tasks.add(taskId, updatedTask);
      };
    };
  };

  public query ({ caller }) func getTasks() : async [Task] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view tasks");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (caller == f.parent) {
          tasks.values().toArray().sort(Task.compareByStatus);
        } else {
          let assignedTasks = tasks.values().toArray().filter(
            func(task) { task.assignedChild == caller }
          );
          assignedTasks.sort(Task.compareByStatus);
        };
      };
    };
  };

  // Reward Management
  public shared ({ caller }) func createReward(title : Text, starPrice : Nat, rewardType : RewardType, durationSeconds : ?Nat) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can create rewards");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can create rewards");
        };

        let domainsToUnblock = rewardTypeDomains.get(rewardType);

        let rewardId = "R" # rewardCounter.toText();
        rewardCounter += 1;
        rewards.add(
          rewardId,
          {
            id = rewardId;
            title;
            starPrice;
            rewardType;
            domainsToUnblock;
            durationSeconds;
          },
        );
        rewardId;
      };
    };
  };

  public query ({ caller }) func getRewards() : async [Reward] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view rewards");
    };
    rewards.values().toArray();
  };

  func getStars(childId : Principal) : Nat {
    let child = children.get(childId);
    switch (child) {
      case (null) { Runtime.trap("Child not found") };
      case (?c) { c.starBalance };
    };
  };

  func addStars(childId : Principal, stars : Nat) {
    let childIdValue = childId;
    let child = children.get(childIdValue);
    switch (child) {
      case (null) { Runtime.trap("Child not found") };
      case (?c) {
        let updatedChild = {
          c with starBalance = c.starBalance + stars;
        };
        updateChild(updatedChild);
      };
    };
  };

  func subtractStars(childId : Principal, stars : Nat) {
    let child = children.get(childId);
    switch (child) {
      case (null) { Runtime.trap("Child not found") };
      case (?c) {
        if (c.starBalance < stars) { Runtime.trap("Insufficient stars.") };
        let updatedChild = {
          c with starBalance = c.starBalance - stars;
        };
        updateChild(updatedChild);
      };
    };
  };

  public shared ({ caller }) func claimReward(rewardId : Text) : async Text {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can claim rewards");
    };
    let reward = switch (rewards.get(rewardId)) {
      case (null) { Runtime.trap("Reward not found") };
      case (?reward) { reward };
    };
    let child = switch (children.get(caller)) {
      case (null) { Runtime.trap("Not a child: only children can claim rewards") };
      case (?child) { child };
    };
    if (child.starBalance < reward.starPrice) {
      Runtime.trap("Insufficient stars for this reward");
    };

    let claimId = "C" # claimCounter.toText();
    claimCounter += 1;
    rewardClaims.add(
      claimId,
      {
        id = claimId;
        child = caller;
        reward = rewardId;
        status = #Pending;
        startTime = null;
        endTime = null;
      },
    );
    claimId;
  };

  func buildRequestBody(domains : [Text], isBlock : Bool) : Text {
    let action = if (isBlock) { "block" } else { "allow" };
    let entries_array = domains.foldRight(
      "",
      func(domain, acc) {
        (if (acc != "") { acc # "," } else { "" }) # "{" # "\"action\": \"" # action # "\", \"domain\": \"" # domain # "\"}"
      },
    );
    "{" # "\"add\": { \"entries\": [" # entries_array # "] } }";
  };

  public query ({ caller }) func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  public shared ({ caller }) func approveRewardClaim(claimId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can approve reward claims");
    };
    switch (family) {
      case (null) { Runtime.trap("Family does not exist.") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can approve reward claims");
        };

        let claim = switch (rewardClaims.get(claimId)) {
          case (null) { Runtime.trap("Claim not found") };
          case (?c) { c };
        };

        if (claim.status != #Pending) {
          Runtime.trap("Claim is not in Pending status");
        };

        let reward = switch (rewards.get(claim.reward)) {
          case (null) { Runtime.trap("Reward not found") };
          case (?r) { r };
        };

        if (getStars(claim.child) < reward.starPrice) {
          Runtime.trap("Insufficient stars to claim reward.");
        };

        subtractStars(claim.child, reward.starPrice);

        switch (reward.domainsToUnblock) {
          case (null) {};
          case (?domainsToAllow) {
            let parentCredential = nextDNSCredentials.get(f.parent.toText());
            switch (parentCredential) {
              case (null) {
                addStars(claim.child, reward.starPrice);
                Runtime.trap("No NextDNS credentials found for parent. Please save credentials first.");
              };
              case (?cred) {
                let outcallStatus = await OutCall.httpPostRequest(
                  "https://api.nextdns.io/profiles/" # cred.profileId # "/lists",
                  [
                    {
                      name = "X-API-Key";
                      value = cred.apiKey;
                    },
                    {
                      name = "Content-Type";
                      value = "application/json";
                    },
                  ],
                  buildRequestBody(domainsToAllow, false),
                  transform,
                );
                if (not outcallStatus.isEmpty()) {
                  addStars(claim.child, reward.starPrice);
                  Runtime.trap("NextDNS responded with an error: " # outcallStatus # ". Reward claim approval rolled back.");
                };
              };
            };
          };
        };

        let updatedClaim = {
          id = claim.id;
          child = claim.child;
          reward = claim.reward;
          status = #Approved;
          startTime = claim.startTime;
          endTime = claim.endTime;
        };
        rewardClaims.add(claimId, updatedClaim);
      };
    };
  };

  public shared ({ caller }) func rejectRewardClaim(claimId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can reject reward claims");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can reject reward claims");
        };
        let claim = switch (rewardClaims.get(claimId)) {
          case (null) { Runtime.trap("Claim not found") };
          case (?claim) { claim };
        };
        let updatedClaim = {
          id = claim.id;
          child = claim.child;
          reward = claim.reward;
          status = #Rejected;
          startTime = claim.startTime;
          endTime = claim.endTime;
        };
        rewardClaims.add(claimId, updatedClaim);
      };
    };
  };

  public shared ({ caller }) func activateTimedReward(claimId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can activate timed rewards");
    };
    let claim = switch (rewardClaims.get(claimId)) {
      case (null) { Runtime.trap("Claim not found") };
      case (?claim) { claim };
    };

    if (claim.child != caller) {
      Runtime.trap("Unauthorized: Only the child who owns this claim can activate it");
    };

    if (claim.status != #Approved) {
      Runtime.trap("Claim must be approved to activate");
    };

    let reward = switch (rewards.get(claim.reward)) {
      case (null) { Runtime.trap("Reward not found") };
      case (?reward) { reward };
    };

    let duration = switch (reward.durationSeconds) {
      case (null) { Runtime.trap("Reward must have a duration") };
      case (?d) { d };
    };

    let currentTime = Time.now();
    let endTime = currentTime + duration.toInt() * 1000000000;

    let updatedClaim = {
      id = claim.id;
      child = claim.child;
      reward = claim.reward;
      status = #Active;
      startTime = ?currentTime;
      endTime = ?endTime;
    };
    rewardClaims.add(claimId, updatedClaim);
  };

  public shared ({ caller }) func expireTimedReward(claimId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can expire timed rewards");
    };
    let claim = switch (rewardClaims.get(claimId)) {
      case (null) { Runtime.trap("Claim not found") };
      case (?claim) { claim };
    };

    if (claim.child != caller) {
      Runtime.trap("Unauthorized: Only the child who owns this claim can expire it");
    };

    if (claim.status != #Active) {
      Runtime.trap("Claim must be active to expire");
    };

    let updatedClaim = {
      id = claim.id;
      child = claim.child;
      reward = claim.reward;
      status = #Expired;
      startTime = claim.startTime;
      endTime = claim.endTime;
    };
    rewardClaims.add(claimId, updatedClaim);
  };

  // Wish Management
  public shared ({ caller }) func addWish(title : Text, price : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can add wishes");
    };
    let child = switch (children.get(caller)) {
      case (null) { Runtime.trap("Not a child: only children can submit wishes") };
      case (?child) { child };
    };
    let newWish = {
      wishId = wishCounter;
      childPrincipal = caller;
      childName = child.displayName;
      title;
      price;
      status = #Pending;
    };
    wishes.add(wishCounter, newWish);
    wishCounter += 1;
  };

  public query ({ caller }) func listPendingWishes() : async [Wish] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view pending wishes");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can view pending wishes");
        };
        wishes.values().toArray().filter(
          func(wish) { wish.status == #Pending }
        );
      };
    };
  };

  public shared ({ caller }) func approveWish(wishId : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can approve wishes");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can approve wishes");
        };
        let wish = switch (wishes.get(wishId)) {
          case (null) { Runtime.trap("Wish not found") };
          case (?wish) { wish };
        };
        let updatedWish = {
          wishId = wish.wishId;
          childPrincipal = wish.childPrincipal;
          childName = wish.childName;
          title = wish.title;
          price = wish.price;
          status = #Approved;
        };
        wishes.add(wishId, updatedWish);
        let rewardId = "R" # rewardCounter.toText();
        rewardCounter += 1;
        rewards.add(
          rewardId,
          {
            id = rewardId;
            title = wish.title;
            starPrice = wish.price;
            rewardType = #watchYouTube;
            domainsToUnblock = null;
            durationSeconds = null;
          },
        );
      };
    };
  };

  public shared ({ caller }) func rejectWish(wishId : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can reject wishes");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can reject wishes");
        };
        let wish = switch (wishes.get(wishId)) {
          case (null) { Runtime.trap("Wish not found") };
          case (?wish) { wish };
        };
        let updatedWish = {
          wishId = wish.wishId;
          childPrincipal = wish.childPrincipal;
          childName = wish.childName;
          title = wish.title;
          price = wish.price;
          status = #Rejected;
        };
        wishes.add(wishId, updatedWish);
      };
    };
  };

  public query ({ caller }) func listMyWishes() : async [Wish] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view wishes");
    };
    switch (children.get(caller)) {
      case (null) { Runtime.trap("Not a child: only children can view their wishes") };
      case (?_) {};
    };
    wishes.values().toArray().filter(
      func(wish) { wish.childPrincipal == caller }
    );
  };

  // Role and Admin Queries
  public query ({ caller }) func getRole() : async { #Parent; #Child; #Unknown } {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      return #Unknown;
    };
    switch (family) {
      case (null) { #Unknown };
      case (?f) {
        if (f.parent == caller) {
          #Parent;
        } else if (children.containsKey(caller)) {
          #Child;
        } else {
          #Unknown;
        };
      };
    };
  };

  public query ({ caller }) func getChildren() : async [Child] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view children");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can view children");
        };
        children.values().toArray();
      };
    };
  };

  // Parent sees all claims; children see only their own claims
  public query ({ caller }) func getRewardClaims() : async [RewardClaim] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view reward claims");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent == caller) {
          rewardClaims.values().toArray();
        } else if (children.containsKey(caller)) {
          rewardClaims.values().toArray().filter(
            func(claim) { claim.child == caller }
          );
        } else {
          Runtime.trap("Unauthorized: Only family members can view reward claims");
        };
      };
    };
  };

  // NextDNS Settings
  public query ({ caller }) func getNextDNSCredentials() : async ?NextDNSCredentials {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can get NextDNS credentials");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only the parent can get NextDNS credentials");
        };
        let nextDNSKey = caller.toText();
        nextDNSCredentials.get(nextDNSKey);
      };
    };
  };

  public shared ({ caller }) func saveNextDNSCredentials(apiKey : Text, profileId : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can save NextDNS credentials");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only the parent can save NextDNS credentials");
        };
        let nextDNSKey = caller.toText();
        let newCredentials = {
          profileId;
          apiKey;
        };
        nextDNSCredentials.add(nextDNSKey, newCredentials);
      };
    };
  };

  // Default Rewards
  public shared ({ caller }) func seedRewardTypeDomains() : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can seed reward type domains");
    };

    let existing = rewardTypeDomains.values().toArray().filter(
      func(domains) { domains.size() > 0 }
    );
    if (existing.size() > 0) { return () };

    let youtubeDomains = ["youtube.com", "googlevideo.com", "ytimg.com"];
    let netflixDomains = ["netflix.com", "nflxvideo.com", "nflximg.com"];
    let robloxDomains = ["roblox.com", "rbx.com", "roblox.gg"];

    rewardTypeDomains.add(#watchYouTube, youtubeDomains);
    rewardTypeDomains.add(#watchNetflix, netflixDomains);
    rewardTypeDomains.add(#playRoblox, robloxDomains);
  };

  public shared ({ caller }) func createDefaultRewards() : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can create default rewards");
    };
    switch (family) {
      case (null) { Runtime.trap("No family exists") };
      case (?f) {
        if (f.parent != caller) {
          Runtime.trap("Only parent can create default rewards");
        };
        let existing = rewards.values().toArray().filter(
          func(r) { r.title == "Watch YouTube" }
        );
        if (existing.size() > 0) { return () };

        let rewardId = "R" # rewardCounter.toText();
        rewardCounter += 1;
        rewards.add(
          rewardId,
          {
            id = rewardId;
            title = "Watch YouTube";
            starPrice = 1;
            rewardType = #watchYouTube;
            domainsToUnblock = ?["youtube.com", "googlevideo.com", "ytimg.com"];
            durationSeconds = ?900;
          },
        );
      };
    };
  };
};
