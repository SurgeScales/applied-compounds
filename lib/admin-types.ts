export const ALL_PERMISSIONS=['dashboard','orders','inventory','movements','new_sale','customers','ai_companion','newsletter','affiliates','settings'] as const;
export type AdminPermission=typeof ALL_PERMISSIONS[number];
