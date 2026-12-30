import {files} from './model-files.js'
import {shellDelivery} from '../../AutoIndustry/assets/model-stream.js'

export const {prime,loadShell,download}=shellDelivery({
 files,prefix:'911',label:'911',
 subtitle:'992.1　/　3.0 L　/　Carrera S',offline:globalThis.pola911Offline
})
