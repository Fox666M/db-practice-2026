const assert = require('node:assert/strict')
const {example,solve,degreeThreeExample,nodeDegrees} = require('./flow.js')
const data=example()
function check(net,expected,limit=false) {
    const r=solve(net,limit)
    const actual=[r.optimistic,r.realistic,r.total]
    actual.forEach((x,i)=>assert.ok(Math.abs(x-expected[i])<0.0001))
    r.lines.forEach((x,i)=>assert.ok(x<=net.links[i][2]+0.0001))
    r.flows.forEach((x,i)=>assert.ok(x>=net.users[i][2]-0.0001))
}
check(data,[2880,750,7500])
check(data,[1000,750,7500],true)
data.nodes[4][2]=1000
data.links[0][2]=300
check(data,[2680,5800/9,5800])
data.users[0][2]=5000
assert.throws(()=>solve(data), /невыполнимы/)
const simple={nodes:[[1,0,100,80]],links:[],users:[[1,1,10,20],[2,1,10,90]]}
check(simple,[70,40,80])
check(simple,[20,20,80],true)
const demo=degreeThreeExample()
check(demo,[2900,1500,3000])
assert.ok(demo.nodes.every(([id])=>nodeDegrees(demo).get(id)===3))
assert.deepEqual([...nodeDegrees({nodes:[[7],[9],[12],[15]],links:[[7,9],[9,12]]}).values()],[1,2,1,0])
console.log('7 сценариев расчёта и 2 проверки степеней пройдены')

