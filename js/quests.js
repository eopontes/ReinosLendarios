import { REALMS } from "./worlds.js";

export function createQuestState() {
  return { defeated: Array(REALMS.length).fill(0), completed: Array(REALMS.length).fill(false) };
}

export function progressQuest(state, realmIndex) {
  if (state.completed[realmIndex]) return { completed: false, count: state.defeated[realmIndex] };
  const target = realmIndex === REALMS.length - 1 ? 1 : 3;
  state.defeated[realmIndex] = Math.min(target, state.defeated[realmIndex] + 1);
  const completed = state.defeated[realmIndex] >= target;
  if (completed) state.completed[realmIndex] = true;
  return { completed, count: state.defeated[realmIndex] };
}

export function questForRealm(state, realmIndex) {
  const realm = REALMS[realmIndex];
  const boss = realmIndex === REALMS.length - 1;
  const target = boss ? 1 : 3;
  const count = Math.min(state.defeated[realmIndex] || 0, target);
  return {
    title: boss ? "O Último Dragão" : ["Ecos da Floresta", "Areias do Presságio", "Silêncio Branco", "Sussurros na Névoa", "Coração das Ilhas", "Fúria Adormecida"][realmIndex],
    description: boss ? "Enfrente o Dragão Ancestral e encerre a corrupção dos reinos." : `Derrote ${target} ${realm.enemy.toLowerCase()}${target > 1 ? "s" : ""} que ameaçam a região.`,
    count,
    target,
    done: Boolean(state.completed[realmIndex]),
    xp: boss ? 1200 : 120
  };
}
