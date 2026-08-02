const PlayerState = {
    gold: 20,
    backpack: {
        width: 1,
        height: 1,
        capacity: 1
    },
    inventory: [],

    // Dynamic stats modified by upgrades
    speedMultiplier: 1.0,
    dicePayout: 2,
    purchasedUpgrades: [],

    // Temporary data for the current trip
    currentTrip: {
        destinationId: null,
        timeLeft: 0,
        totalTime: 0,
        isBuying: false,
        pendingPurchases: []
    }
};