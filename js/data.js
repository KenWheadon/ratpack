/**
 * GameData
 * 
 * A static database of all items, locations, and upgrades available in the game.
 * Separating this from the game logic makes it much easier to balance the economy,
 * tweak travel times, and design new Tetris-style inventory shapes later.
 */
const GameData = {
    // ─────────────────────────────────────────────────────────
    // ITEMS (The Goods you buy, pack, and sell)
    // ─────────────────────────────────────────────────────────
    items: {
        'cheese_wedge': {
            name: 'Aged Cheddar',
            basePrice: 5,
            description: 'A standard wedge of aged cheese. A rat classic.',
            image: 'item-cheese.png',
            rarity: 'common',
            // Simple width/height for now. You can expand this to an array of grid 
            // coordinates (e.g., [[1,1], [1,0]]) if you want L-shapes later!
            size: { w: 1, h: 1 }
        },
        'shiny_button': {
            name: 'Shiny Button',
            basePrice: 15,
            description: 'Fell off a human\'s coat. Highly valued for its gleam.',
            image: 'item-button.png',
            rarity: 'uncommon',
            size: { w: 1, h: 1 }
        },
        'half_apple': {
            name: 'Discarded Apple Core',
            basePrice: 8,
            description: 'Still has a few good bites left.',
            image: 'item-apple.png',
            rarity: 'common',
            size: { w: 2, h: 1 } // Takes up 2 horizontal slots
        },
        'silver_thimble': {
            name: 'Silver Thimble',
            basePrice: 50,
            description: 'Makes a perfect helmet or a very expensive cup.',
            image: 'item-thimble.png',
            rarity: 'rare',
            size: { w: 1, h: 2 } // Takes up 2 vertical slots
        },
        'pocket_watch': {
            name: 'Broken Pocket Watch',
            basePrice: 120,
            description: 'It ticks twice a day. A masterwork of human engineering.',
            image: 'item-watch.png',
            rarity: 'epic',
            size: { w: 2, h: 2 } // A large 2x2 bulky item
        }
    },

    // ─────────────────────────────────────────────────────────
    // LOCATIONS (Destinations for merchant trips)
    // ─────────────────────────────────────────────────────────
    locations: {
        'sewer_market': {
            name: 'The Dripping Market',
            travelTime: 30, // 30 seconds base time
            description: 'Close, damp, and reliable. A good place for beginners.',
            possibleItems: ['cheese_wedge', 'half_apple'],
            // Price volatility: Items here will sell for 80% to 110% of their base price
            priceModifier: { min: 0.8, max: 1.1 }
        },
        'alley_bazaar': {
            name: 'Alleyway Bazaar',
            travelTime: 120, // 2 minutes base time
            description: 'Dangerous but lucrative. Watch out for stray cats.',
            possibleItems: ['cheese_wedge', 'shiny_button', 'silver_thimble'],
            priceModifier: { min: 1.0, max: 1.5 }
        },
        'human_house': {
            name: 'The Big House',
            travelTime: 300, // 5 minutes base time
            description: 'A massive trek into the human dwelling. Huge risks, massive payouts.',
            possibleItems: ['shiny_button', 'silver_thimble', 'pocket_watch'],
            priceModifier: { min: 1.2, max: 2.5 }
        }
    },

    // ─────────────────────────────────────────────────────────
    // UPGRADES (Available in the MarketScreen)
    // ─────────────────────────────────────────────────────────
    upgrades: {
        'bag_width_1': {
            name: 'Stitched Pouch',
            description: 'Adds 1 column of space to your backpack.',
            type: 'backpack_width', // Tells the logic what stat to modify
            statValue: 1,
            baseCost: 50
        },
        'bag_width_2': {
            name: 'Leather Satchel',
            description: 'Adds another column of space to your backpack.',
            type: 'backpack_width',
            statValue: 1,
            baseCost: 150
        },
        'bag_height_1': {
            name: 'Deep Bottom Bag',
            description: 'Adds 1 row of space to your backpack.',
            type: 'backpack_height',
            statValue: 1,
            baseCost: 80
        },
        'speed_shoes_1': {
            name: 'Bottlecap Shoes',
            description: 'Reduces all travel times by 10%.',
            type: 'travel_speed',
            statValue: 0.90, // Multiplier for travel time
            baseCost: 200
        },
        'dice_luck_1': {
            name: 'Loaded Dice',
            description: 'Winning a bet pays out 3 Gold instead of 2.',
            type: 'dice_payout',
            statValue: 3,
            baseCost: 350
        }
    }
};