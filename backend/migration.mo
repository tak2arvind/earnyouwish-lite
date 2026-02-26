import Map "mo:core/Map";

module {
  type OldReward = {
    id : Text;
    title : Text;
    starPrice : Nat;
    domainsToUnblock : ?[Text];
    durationSeconds : ?Nat;
  };

  type OldActor = {
    rewards : Map.Map<Text, OldReward>;
  };

  type NewReward = {
    id : Text;
    title : Text;
    starPrice : Nat;
    rewardType : { #watchYouTube; #watchNetflix; #playRoblox };
    domainsToUnblock : ?[Text];
    durationSeconds : ?Nat;
  };

  type NewActor = {
    rewards : Map.Map<Text, NewReward>;
  };

  public func run(old : OldActor) : NewActor {
    let newRewards = old.rewards.map<Text, OldReward, NewReward>(
      func(_id, oldReward) {
        { oldReward with rewardType = #watchYouTube };
      }
    );
    { rewards = newRewards };
  };
};
