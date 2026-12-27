/** Icon registry: maps the "icon" keys used in JSON to lucide-react components (tree-shaken). */
import {
  Truck, HardHat, Stethoscope, Zap, Flame, Droplets, ChefHat, Factory, Tractor, Wrench, GraduationCap, Warehouse,
  Bike, HeartHandshake, BedDouble, Sparkles, Scissors, PaintRoller,
  type LucideIcon,
} from 'lucide-react';

export const icons: Record<string, LucideIcon> = {
  truck: Truck, hardHat: HardHat, stethoscope: Stethoscope, zap: Zap, flame: Flame, droplets: Droplets,
  chefHat: ChefHat, factory: Factory, tractor: Tractor, wrench: Wrench, graduationCap: GraduationCap, warehouse: Warehouse,
  bike: Bike, heartHandshake: HeartHandshake, bedDouble: BedDouble, sparkles: Sparkles, scissors: Scissors, paintRoller: PaintRoller,
};
