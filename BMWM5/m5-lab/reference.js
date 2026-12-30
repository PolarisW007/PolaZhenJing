import {book} from './mechanics.js'
const bmw='https://newsroom.bmwgroup.com/global/'
export const launch=bmw+'the-new-bmw-m5_20260722114152244'
export const museum='https://www.bmw-m.com/en/topics/magazine-article-pool/der-bmw-m5-f90-von-2017.html.html'
export const brakes='https://newsroom.bmwgroup.com/americas/the-all-new-2018-bmw-m5-the-quintessential-high-performance-sedan'
export const gearbox='https://www.zf.com/products/en/cars/products_64238.html'
export const specs=bmw+'download/532fbfa8-3331-4692-abda-1b9e4ec6cdd0/20260722114123374-696.pdf'
export const press=bmw+'download/c12295cd-e38a-483d-a584-a1cfa07138a8/20260722114123264-776.pdf'
export const origin='https://sketchfab.com/3d-models/2018-bmw-m5-f90-5478e978bd634337adc8e3dc413fbfa3'
export const videos={
 0:['M5 与 M xDrive','https://newsroom.bmwgroup.com/global/asset/92eebda7-b0c4-42d1-b0bf-1a950aa49643/d27391d452bbc5166d3565c0d272fb4201ef7a25/?t=1'],
 5:['座舱设计','https://newsroom.bmwgroup.com/global/asset/98882f05-639d-4708-9e59-ddcdc860e492/b129d4c181fb717425c8f14bb7526bd77543989e/?t=1'],
 6:['车身设计','https://newsroom.bmwgroup.com/global/asset/0eae2e4b-c53d-4b90-b9ea-3e28c018e352/8115e7342affc3de5ccecc23220b91a566e0c202/?t=1'],
 7:['公路行驶','https://newsroom.bmwgroup.com/global/asset/5c8215c8-fa2c-41ad-832a-c9094ce5c16c/0e5288a9edd0db6de6bdc9e5f7f740c9a39806e9/?t=1'],
 8:['赛道行驶','https://newsroom.bmwgroup.com/global/asset/61888764-f8c6-425d-89f7-f8ff288569e0/ccb9674f8182576714ab4863db65d02b92910ebe/?t=1'],
 11:['M xDrive 原理动画 · 英文','https://newsroom.bmwgroup.com/global/asset/4fb7b515-fca0-4e7e-b177-216d5c89f67f/bc5bef87733c6f7992435f6efdd1bc76cef9a163/?t=1']
}
const relate={
 open:['整车布局','车长 4,965 mm，轴距 2,982 mm。四个侧门、五个座位，行李厢标称 530 L。',9,6],
 start:['启动与供电','首发 F90 使用轻量化锂离子蓄电池，红色起动按钮位于方向盘右侧。',10,5],
 v8:['S63 双涡轮 V8','缸径 89.0 mm，冲程 88.3 mm。缸径与冲程代入八缸排量公式，得到约 4,395 cm³。',4,0],
 oil:['发动机润滑','宝马特别列出了前部小油池和改进的供油设计，用于适应持续的高动态负荷。',4,8],
 boost:['两台双涡管增压器','跨缸列歧管把排气送向 V 形夹角内的两台增压器，压缩后的进气采用间接冷却。',4,0],
 shift:['M Steptronic','八个前进挡，一挡 5.000，六挡 1.000，八挡 0.640。变矩器锁止与挡位变换是两个动作。',6,11],
 drive:['M xDrive','前后轴的扭矩分配由分动箱完成。三种驱动模式与不同的稳定控制设定配合。',5,11],
 diff:['主动式 M 差速器','后桥左右轮之间的分配由主动式 M 差速器负责，主减速比为 3.15。',5,11],
 bump:['自适应 M 悬架','前桥双叉臂，后桥五连杆。与轮距一起看，前桥 1,626 mm，后桥 1,595 mm。',7,7],
 steer:['M Servotronic','电动助力和可变传动比转向，原厂规格表中的整体转向比是 14.3∶1。',7,7],
 brake:['M 复合制动器','标准复合制动盘前 395 × 36 mm，后 380 × 28 mm。前轮用六活塞固定钳，后轮用单活塞浮动钳。',8,8],
 wet:['动态稳定控制','F90 将发动机、稳定控制、分动箱和主动式 M 差速器联动，用于协调驱动与车身运动。',5,11],
 heat:['车头换热器','前脸的进气口同时服务于发动机、增压空气、机油和制动器的热管理。',9,6],
 ac:['座舱温度调节','车头换热器集中布置。动画分开显示座舱制冷剂和发动机冷却液两条回路。',10,5],
 exhaust:['双路排气','两路排气中设有共振器，尾部使用阀门控制声浪。车尾保留左右各两个排气口。',4,8],
 aero:['冷却进气与外形','前保险杠的大开口向换热器和制动器导风，中央区域也布置有机油冷却器。',9,6],
 lights:['前后灯组','将模型旋转到车尾，对照发布影像中外侧灯组与行李厢盖内侧灯组的边界。',9,6],
 seat:['驾驶座舱','左舵五座布局。宝马首发资料介绍了 M1、M2 快捷键、换挡拨片和抬头显示。',10,5]
}
// Resolve after all modules register their parts.
export function comparison(id){
 const k=book[id].lesson,[title,note,page,video]=relate[k],v=videos[video]
 const extra=k==='brake'?[['BMW USA · 制动器尺寸与钳型',brakes]]:k==='shift'?[['ZF · 八速自动变速箱结构',gearbox]]:[]
 return {title,note,links:[...extra,['宝马原厂技术资料 · 第 '+page+' 页',press+'#page='+page],['原厂规格表 · PDF',specs],['实车视频 · '+v[0],v[1]]]}
}
