import { ICONS, LEVELS } from './config';
type Definition = {name:string;level:string;tone:string;sources:Readonly<Record<string,string>>};
export function resolveIcon(semantic:string, level='', tone='') {
  const definition = (ICONS as Readonly<Record<string,Definition>>)[semantic];
  if (!definition) return null;
  const resolvedLevel = level || definition.level, resolvedTone = tone || definition.tone;
  if (!Object.prototype.hasOwnProperty.call(LEVELS,resolvedLevel) || !definition.sources[resolvedTone]) return null;
  return {src:definition.sources[resolvedTone],level:resolvedLevel};
}
