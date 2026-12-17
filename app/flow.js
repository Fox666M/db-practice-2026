function example() {
    const nodes = [5000,5000,5000,2000,4000,3000,3000,3000,3000,3000,3000,3000,3000,3000]
        .map((cap,i) => [i+1, i<3 ? 0 : i<7 ? 1 : i<11 ? 2 : 3, cap, i<3 ? 5000 : 0])
    const links = [[1,4],[1,5],[2,5],[2,6],[3,6],[3,7],[4,8],[5,8],[5,9],[6,9],
        [6,10],[7,10],[7,11],[8,12],[9,12],[9,13],[10,13],[10,14],[11,14]]
    const users = Array.from({length:9}, (_,i) => [28281+i,12+Math.floor(i/3),i ? 20 : 100,1000])
    return {nodes, links:links.map(pair=>[...pair,1500]), users}
}

function degreeThreeExample() {
    const nodes = [0,1,1,1,2,2,2,2,3,3,3,4].map((layer,i)=>
        [i+1,layer,3000,i===0 ? 3000 : 0])
    const links = [[1,2],[1,3],[1,4],
        [2,5],[2,6],[3,6],[3,7],[4,7],[4,8],
        [5,9],[5,10],[6,9],[7,11],[8,10],[8,11],
        [9,12],[10,12],[11,12]]
    return {nodes,links:links.map(pair=>[...pair,1000]),users:[[1,12,100,3000],[2,12,100,3000]]}
}

function nodeDegrees({nodes,links}) {
    const degrees = new Map(nodes.map(([id])=>[id,0]))
    for (const [from,to] of links) {
        degrees.set(from,degrees.get(from)+1)
        degrees.set(to,degrees.get(to)+1)
    }
    return degrees
}

function validate({nodes,links,users}) {
    for (const [rows,size] of [[nodes,4],[links,3],[users,4]]) {
        if (!Array.isArray(rows) || rows.length > 500 || rows.some(row =>
            !Array.isArray(row) || row.length !== size ||
            row.some(x => !Number.isInteger(x) || x < 0 || x > 10000000)))
            throw Error('Проверьте число столбцов и целые неотрицательные значения')
    }
    const layers = new Map(nodes.map(([id,layer])=>[id,layer]))
    if (!nodes.some(n=>n[1]===0) || !users.length) throw Error('Нужны шлюз и абоненты')
    if (layers.size !== nodes.length || new Set(users.map(u=>u[0])).size !== users.length)
        throw Error('Повторяется номер узла или абонента')
    for (const [from,to] of links)
        if (!(layers.get(from)<layers.get(to))) throw Error('Линия должна идти к следующему или более дальнему слою')
    for (const [,id] of users)
        if (!layers.has(id)) throw Error('Не найден узел абонента')
}

// Каждой дуге соответствует обратная для перераспределения потока.
function network({nodes,links,users}, minimum) {
    const graph = new Map()
    function edge(a,b,cap) {
        if (!graph.has(a)) graph.set(a,[])
        if (!graph.has(b)) graph.set(b,[])
        const f = {to:b, left:cap}
        const r = {to:a, left:0, back:f}
        f.back = r
        graph.get(a).push(f)
        graph.get(b).push(r)
        return f
    }
    const ports = nodes.map(([id,layer,cap,up])=>{
        if (layer===0) edge('start',id,up)
        return edge(id,'out'+id,cap)
    })
    const lines = links.map(([a,b,cap])=>edge('out'+a,b,cap))
    const ends = users.map((u,i)=>edge('out'+u[1],'end',minimum[i]))

    function fill() {
        while (true) {
            const queue = ['start']
            const prev = new Map([['start',null]])
            for (const a of queue) {
                if (prev.has('end')) break
                for (const e of graph.get(a)) {
                    if (e.left>1e-9 && !prev.has(e.to)) {
                        prev.set(e.to,e)
                        queue.push(e.to)
                    }
                }
            }
            if (!prev.has('end')) return
            const path = []
            for (let e=prev.get('end'); e; e=prev.get(e.back.to)) path.push(e)
            const amount = Math.min(...path.map(e=>e.left))
            for (const e of path) {
                e.left -= amount
                e.back.left += amount
            }
        }
    }
    fill()
    if (ends.some(e=>e.left>1e-7)) return null
    return {fill, ends, lines, ports}
}

function solve(data, limited=false) {
    validate(data)
    const {nodes,users} = data
    const bound = nodes.reduce((s,n)=>s+n[3],0)
    const min = users.map(u=>u[2])
    const max = users.map(u=>limited ? Math.min(u[3],bound) : bound)
    if (min.some((v,i)=>v>max[i]) || !network(data,min))
        throw Error('Договорные минимумы невыполнимы')

    const best = users.map((u,i)=>{
        const net = network(data,min)
        net.ends[i].left += max[i]-min[i]
        net.fill()
        return net.ends[i].back.left
    })
    const optimistic = Math.min(...best)
    let low = 0, high = optimistic
    while (high-low>0.000001) {
        const mid = (low+high)/2
        if (network(data,min.map(x=>Math.max(x,mid)))) low=mid
        else high=mid
    }
    const guaranteed = min.map(x=>Math.max(x,low))
    const net = network(data,guaranteed)
    net.ends.forEach((e,i)=>e.left += max[i]-guaranteed[i])
    net.fill()
    const flows = net.ends.map(e=>e.back.left)
    return {optimistic,realistic:low,total:flows.reduce((s,x)=>s+x,0),
        best,flows,lines:net.lines.map(e=>e.back.left),ports:net.ports.map(e=>e.back.left)}
}

if (typeof module !== 'undefined') module.exports = {solve,example,degreeThreeExample,nodeDegrees}
