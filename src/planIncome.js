// Ручні доходи, які додаються до плану виручки (банер плану на головній та Архів).
// План рахує надходження з банку; туризм часто платять готівкою чи на іншу картку, тому
// ручні операції категорії «Туристичні групи» (tourism) теж ідуть у план.
// Решту ручних доходів не додаємо: вони зазвичай дублюють банківські надходження.
export const PLAN_MANUAL_CATEGORIES = ['tourism']

export function manualPlanIncome(transactions = []) {
  return (transactions || [])
    .filter(t => t && t.type === 'income' && PLAN_MANUAL_CATEGORIES.includes(t.category) && t.date && Number(t.amount) > 0)
    .map(t => ({
      id: `manual-${t.id}`,
      // «2026-11-29» → полудень місцевого часу, щоб операція не з'їхала на сусідній день
      date: /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? `${t.date}T12:00:00` : t.date,
      amount: Number(t.amount),
      type: 'income',
      manual: true,
    }))
}
