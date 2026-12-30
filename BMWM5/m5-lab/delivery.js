import {files} from './model-files.js'
import {shellDelivery} from '../../AutoIndustry/assets/model-stream.js'

export const {prime,loadShell,download}=shellDelivery({
 files,prefix:'m5',label:'BMW M5',
 subtitle:'F90　/　4.4 L V8　/　M xDrive',offline:globalThis.m5Offline
})
