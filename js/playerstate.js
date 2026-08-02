/**
 * PlayerState
 * Manages currency, inventory, and unlocked locations/upgrades.
 * Automatically syncs with HTML5 localStorage.
 */
class PlayerState {
    constructor() {
        this.saveKey = 'ratPackSaveData';

        // Default Starting State
        this.data = {
            money: 2, // Starts with $2 per your tutorial design
            inventory: [], // Items in the player's bottom drawer
            ratBackpack: [], // Items currently on the rat
            unlockedMaps: [],
            unlockedUpgrades: [],
            tutorialPhase: 0 // Track onboarding progress
        };

        this.isFirstTime = true;
        this.load();
    }

    /**
     * Loads data from local storage if it exists.
     */
    load() {
        const saved = localStorage.getItem(this.saveKey);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                this.data = { ...this.data, ...parsed };
                this.isFirstTime = false;
            } catch (e) {
                console.error("Save file corrupted, starting fresh.");
            }
        }
    }

    /**
     * Commits current state to local storage.
     */
    save() {
        localStorage.setItem(this.saveKey, JSON.stringify(this.data));
    }

    // --- Mutators (Always call save) ---

    updateMoney(amount) {
        this.data.money += amount;
        this.save();
    }

    addItemToInventory(itemKey) {
        this.data.inventory.push(itemKey);
        this.save();
    }

    removeItemFromInventory(index) {
        this.data.inventory.splice(index, 1);
        this.save();
    }

    unlockMap(mapKey) {
        if (!this.data.unlockedMaps.includes(mapKey)) {
            this.data.unlockedMaps.push(mapKey);
            this.save();
        }
    }

    unlockUpgrade(upgradeKey) {
        if (!this.data.unlockedUpgrades.includes(upgradeKey)) {
            this.data.unlockedUpgrades.push(upgradeKey);
            this.save();
        }
    }

    setTutorialPhase(phase) {
        this.data.tutorialPhase = phase;
        this.save();
    }
}