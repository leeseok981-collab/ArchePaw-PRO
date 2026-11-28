import React from 'react';
import { ChefHat, Flame, Heart, Utensils, X } from 'lucide-react';
import {
  COOKING_RECIPES,
  CookingRecipeId,
  FOOD_CATALOG,
  FoodId,
  HudSnapshot,
} from '../game/types';
import { CraftItemArt } from './CraftItemArt';

interface CookingModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onCookRecipe: (recipeId: CookingRecipeId) => void;
  onEatFood: (foodId?: FoodId) => void;
}

export const CookingModal: React.FC<CookingModalProps> = ({
  hud,
  onClose,
  onCookRecipe,
  onEatFood,
}) => {
  const isCreative = hud.gameMode === 'creative';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090c11]/82 backdrop-blur-sm p-[clamp(8px,2vw,18px)] animate-ui-backdrop"
      style={{
        paddingTop: 'max(clamp(8px,2vw,18px), env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(clamp(8px,2vw,18px), env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(clamp(8px,2vw,18px), env(safe-area-inset-left, 0px))',
        paddingRight: 'max(clamp(8px,2vw,18px), env(safe-area-inset-right, 0px))',
      }}
      onClick={onClose}
    >
      <div
        className="w-[min(95vw,920px)] max-h-[88dvh] flex flex-col rounded-xl bg-[#14171d] border border-[#2c313b] border-t-[3px] border-t-[#fb923c] shadow-2xl overflow-hidden text-[#f1f5f9] animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-[#12141a] border-b border-[#252932] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#2a1d13] border border-[#fb923c]/45 flex items-center justify-center shrink-0">
              <ChefHat className="w-5 h-5 text-[#fb923c]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#f8fafc] truncate">
                요리 조리대 · 수확 작물 &amp; 식재료 요리
              </h2>
              <p className="text-xs text-[#94a3b8] truncate">
                농사 토지에서 기른 작물과 야생 식재료를 조합해 고효율 회복 요리를 만드세요.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1c212b] border border-white/10 text-xs font-mono-num">
              <span className="flex items-center gap-1 text-[#fca5a5]">
                <Heart className="w-3.5 h-3.5" />
                {isCreative ? '∞' : `${hud.hp}/${hud.maxHp}`}
              </span>
              <span className="text-white/20">|</span>
              <span className="flex items-center gap-1 text-[#fdba74]">
                <Utensils className="w-3.5 h-3.5" />
                {isCreative ? '∞' : `${hud.hunger}/${hud.maxHunger}`}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#232730] hover:bg-[#312328] border border-[#353a46] hover:border-[#f87171]/50 text-xs font-bold text-[#e2e8f0] hover:text-[#fecaca] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>닫기</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Recipes Column */}
          <div className="lg:col-span-3 space-y-2.5">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-[3px] h-4 bg-[#fb923c] rounded-full" />
              <Flame className="w-4 h-4 text-[#fb923c]" />
              <span className="text-xs font-bold text-[#f8fafc]">조리 가능 요리 레시피 ({COOKING_RECIPES.length}종)</span>
            </div>

            {COOKING_RECIPES.map((recipe) => {
              const outputFood = FOOD_CATALOG.find((f) => f.id === recipe.foodId);
              const ownedCount = hud.inventory[recipe.foodId] ?? 0;
              const ingredientList = (
                Object.entries(recipe.ingredients) as Array<[FoodId, number]>
              ).map(([foodId, need]) => {
                const fSpec = FOOD_CATALOG.find((f) => f.id === foodId);
                const have = hud.inventory[foodId] ?? 0;
                return {
                  foodId,
                  name: fSpec?.shortLabel || foodId,
                  need: need ?? 0,
                  have,
                  enough: isCreative || have >= (need ?? 0),
                };
              });
              const canCook = ingredientList.every((ing) => ing.enough);

              return (
                <div
                  key={recipe.id}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    canCook
                      ? 'bg-[#1b2029] border-[#fb923c]/40'
                      : 'bg-[#161920] border-[#262b35] opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-[#11141a] border border-white/10 flex items-center justify-center shrink-0">
                        <CraftItemArt itemKey={`food:${recipe.foodId}`} size={34} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#f8fafc]">{recipe.name}</span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold border"
                            style={{
                              backgroundColor: `${recipe.accentHex}1f`,
                              borderColor: `${recipe.accentHex}55`,
                              color: recipe.accentHex,
                            }}
                          >
                            {recipe.categoryLabel}
                          </span>
                          {ownedCount > 0 && (
                            <span className="text-[11px] font-mono-num font-bold text-[#86efac]">
                              보유 ×{ownedCount}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mt-0.5 leading-snug">
                          {recipe.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canCook}
                      onClick={() => onCookRecipe(recipe.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors shrink-0 ${
                        canCook
                          ? 'bg-[#fb923c] hover:bg-[#fdba74] text-[#1a1107] cursor-pointer shadow'
                          : 'bg-[#232833] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      조리하기
                    </button>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ingredientList.map((ing) => (
                        <span
                          key={ing.foodId}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-num font-semibold border ${
                            ing.enough
                              ? 'bg-[#12261e] border-[#22c55e]/35 text-[#86efac]'
                              : 'bg-[#2a1719] border-[#ef4444]/35 text-[#fca5a5]'
                          }`}
                        >
                          {ing.name} {isCreative ? '∞' : ing.have}/{ing.need}
                        </span>
                      ))}
                    </div>

                    {outputFood && (
                      <span className="text-[11px] font-mono-num text-[#cbd5e1] whitespace-nowrap">
                        배고픔 +{outputFood.hungerRestore} · HP +{outputFood.hpRestore} · 기력 +{outputFood.staminaRestore}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pantry & Cooked Dishes Column */}
          <div className="lg:col-span-2 space-y-2.5">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-[3px] h-4 bg-[#facc15] rounded-full" />
              <Utensils className="w-4 h-4 text-[#facc15]" />
              <span className="text-xs font-bold text-[#f8fafc]">보유 식재료 및 완성 요리</span>
            </div>

            <div className="space-y-1.5 max-h-[54vh] overflow-y-auto pr-1">
              {FOOD_CATALOG.map((food) => {
                const count = hud.inventory[food.id] ?? 0;
                const canEat = isCreative || count > 0;
                return (
                  <div
                    key={food.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                      count > 0 || isCreative
                        ? 'bg-[#1a1f28] border-[#2d3340]'
                        : 'bg-[#15181f] border-[#222630] opacity-55'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CraftItemArt itemKey={`food:${food.id}`} size={28} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f8fafc] truncate">{food.name}</div>
                        <div className="text-[10px] font-mono-num text-[#94a3b8]">
                          배고픔 +{food.hungerRestore} · HP +{food.hpRestore}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-xs font-extrabold font-mono-num"
                        style={{ color: count > 0 ? food.colorHex : '#64748b' }}
                      >
                        {isCreative ? '∞' : count}
                      </span>
                      <button
                        type="button"
                        disabled={!canEat}
                        onClick={() => onEatFood(food.id)}
                        className={`px-2 py-1 rounded text-[11px] font-bold whitespace-nowrap ${
                          canEat
                            ? 'bg-[#263242] hover:bg-[#334459] text-[#fde68a] cursor-pointer'
                            : 'bg-[#20242d] text-[#64748b] cursor-not-allowed'
                        }`}
                      >
                        먹기
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
