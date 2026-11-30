// Measurements in the coordinate system of the displayed tabletop art.
const bounds = (x,y,width,height,baseWidth,baseHeight) => ({
  left:x/baseWidth*100,top:y/baseHeight*100,width:width/baseWidth*100,height:height/baseHeight*100
});
const mat = (x,y,width,height) => bounds(x,y,width,height,1700,510);
const map = (x,y,width,height) => bounds(x,y,width,height,900,900);

export function heroRank(rank,side=null) {
  const left=[581,323,65][rank];
  return side===null?mat(left,98,251,290):mat(left+(side===0?126:0),98,125,290);
}
const enemyEdges = [858,986,1115,1244,1373,1502,1629];
export function enemySlot(slot, span = 1) {
  return mat(enemyEdges[slot]+3,96,enemyEdges[Math.min(6,slot+span)]-enemyEdges[slot]-6,291);
}
export const enemyRank = rank => mat(enemyEdges[2*rank]+7,42,86,47);
export const locationSlot = rank => mat([899,1157,1415][rank],394,172,100);
export const intentionPile = mat(516,418,79,57);

export function rewardPair(row,col) {
  if (row!==0 && row!==1) throw Error('Invalid reward row');
  return mat([961,1009,1057,1105,1154,1202][col],row===0?129:294,43,row===0?119:118);
}
export function addSlot(index) {
  return mat(index%2===0?1335:1387,[162,226,290][Math.floor(index/2)],43,59);
}
const mapCenters = {
  Start:[450,740], HEX_3_1:[367,595], HEX_3_2:[533,595],
  HEX_2_1:[283,449], HEX_2_2:[450,449], HEX_2_3:[617,449],
  HEX_1_1:[367,303], HEX_1_2:[533,303], Zenith:[450,159]
};
export function mapHex(id) {
  const [x,y]=mapCenters[id];
  return map(x-76,y-87.5,152,175);
}
export function mapCampfire(id) {
  const [x,y]=mapCenters[id];
  const size=37*1.5;
  return map(x-size/2,y-size/2,size,size);
}
export const mapCard = map(725,392,38,53);
export const point = rectangle => Object.entries(rectangle).map(([key,value])=>`${key}:${value}%`).join(';');
