export function createInventory(saved = {}) {
  return {
    potions: Number.isInteger(saved.potions) ? saved.potions : 3,
    materials: Number.isInteger(saved.materials) ? saved.materials : 0,
    usePotion(player) {
      if (this.potions <= 0) return { used: false, message: "Você não tem poções." };
      if (player.health >= player.maxHealth) return { used: false, message: "Sua vida já está cheia." };
      this.potions--;
      const restored = player.heal(55);
      return { used: true, message: `Poção usada: +${restored} de vida.` };
    }
  };
}
