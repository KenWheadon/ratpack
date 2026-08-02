/**
 * GameData
 * Holds definitions for items, locations, and upgrades for Rat Pack.
 */
const GameData = {
    items: {
        'fake_cheese': {
            name: 'Fake Cheese',
            basePrice: 1,
            description: 'Looks real enough to a rat.',
            image: 'item-fakecheese.webp',
            size: { w: 1, h: 1 }
        },
        'half_apple': {
            name: 'Half Apple',
            basePrice: 3,
            description: 'A slightly bruised core.',
            image: 'item-halfapple.webp',
            size: { w: 1, h: 1 }
        },
        'button': {
            name: 'Shiny Button',
            basePrice: 2,
            description: 'Fell off a winter coat.',
            image: 'item-button.webp',
            size: { w: 1, h: 1 }
        }
    },

    locations: {
        'garbage_dump': {
            name: 'Garbage Dump',
            travelTime: 10, // 10 second travel time for tutorial
            possibleItems: ['fake_cheese'],
            unlockCost: 1
        },
        'sewer_market': {
            name: 'Sewer Market',
            travelTime: 15,
            possibleItems: ['half_apple', 'button'],
            unlockCost: 5 // Or whatever price you want to set post-tutorial
        }
    },

    upgrades: {
        'bag_col_1': {
            name: 'Add column to backpack',
            description: 'Increases your rat\'s carrying capacity.',
            type: 'backpack_width',
            statValue: 1,
            baseCost: 2
        }
    }
};