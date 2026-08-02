/**
 * GameData
 */
const GameData = {
    items: {
        'fake_cheese': {
            name: 'Fake Cheese',
            basePrice: 1,
            description: 'Looks real enough to a human.',
            image: 'item-fake-cheese.webp',
            rarity: 'common',
            size: { w: 1, h: 1 },
            priceModifier: { min: 1.0, max: 3.0 } // 200% swing
        },
        'shiny_button': {
            name: 'Button',
            basePrice: 5,
            description: 'Fell off a human\'s coat. Highly valued for its gleam.',
            image: 'item-button.webp',
            rarity: 'uncommon',
            size: { w: 1, h: 1 }
        },
        'half_apple': {
            name: 'Discarded Half Apple',
            basePrice: 3,
            description: 'Still has a few good bites left.',
            image: 'item-halfapple.webp',
            rarity: 'common',
            size: { w: 1, h: 2 }
        },
        'half_chocolate_bar': {
            name: 'Half Chocolate Bar',
            basePrice: 5,
            description: 'Sweet brown gold.',
            image: 'item-halfchocolatebar.webp',
            rarity: 'rare',
            size: { w: 1, h: 2 }
        }
    },

    locations: {
        'garbage_dump': {
            name: 'Garbage Dump',
            travelTime: 15,
            description: 'Stinks, but the prices are cheap.',
            possibleItems: ['fake_cheese', 'half_apple'],
            priceModifier: { min: 0.9, max: 1.2 },
            unlockCost: 1
        },
        'sewer_market': {
            name: 'The Dripping Market',
            travelTime: 30,
            description: 'Close, damp, and reliable. A good place for beginners.',
            possibleItems: ['cheese_wedge', 'half_apple'],
            priceModifier: { min: 0.8, max: 1.1 },
            unlockCost: 15
        }
    },

    upgrades: {
        'bag_width_1': {
            name: 'Stitched Pouch',
            description: 'Adds 1 column of space to your backpack.',
            type: 'backpack_width',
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
            statValue: 0.90,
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