export const getProgressColor = (progress: number = 0) => {
    if (progress < 25) return "#EF4444"; // Rouge
    if (progress < 50) return "#F97316"; // Orange
    if (progress < 75) return "#EAB308"; // Jaune
    return "#10B981"; // Vert
};
