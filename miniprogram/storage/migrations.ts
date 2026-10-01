import { AppState, cloneState } from '../models/state';
import { validateState } from '../models/validate';
// Central version dispatch. Add a V1 -> V2 transform here when a V2 schema is defined.
// Unknown versions fail closed; they must never be replaced with an empty V1 snapshot.
export function upgradeState(value:unknown):AppState {
 if(!value||typeof value!=='object')throw new Error('备份状态无效');
 const version=(value as {schemaVersion?:unknown}).schemaVersion;
 switch(version){case 1:validateState(value);return cloneState(value);default:throw new Error(`不支持的 schemaVersion: ${String(version)}`);}
}
