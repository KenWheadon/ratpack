const PlayerState = {
    gold: 2,
    backpack: {
        width: 2,
        height: 2,
        items: [] // Items currently packed in the grid
    },
    inventory: [], // Max capacity 10
    unlockedCities: [],
    currentCityPrices: {}, // E.g., { 'garbage_dump': { 'fake_cheese': 1 } }
    isFirstTrip: true,

    // Dynamic stats modified by upgrades
    speedMultiplier: 1.0,
    dicePayout: 2,
    purchasedUpgrades: [],

    // Temporary data for the current trip
    currentTrip: {
        destinationId: null,
        timeLeft: 0,
        totalTime: 0
    }
};

// Global helper to refresh city prices
function refreshCityPrices() {
    Object.keys(GameData.locations).forEach(locKey => {
        const loc = GameData.locations[locKey];
        PlayerState.currentCityPrices[locKey] = {};

        loc.possibleItems.forEach(itemKey => {
            const itemDef = GameData.items[itemKey];
            let price = Math.floor(itemDef.basePrice * (itemDef.priceModifier.min + Math.random() * (itemDef.priceModifier.max - itemDef.priceModifier.min)));

            // First trip Fake Cheese failsafe
            if (PlayerState.isFirstTrip && itemKey === 'fake_cheese') {
                price = 1;
            }

            PlayerState.currentCityPrices[locKey][itemKey] = price;
        });
    });
}