const el = id => document.getElementById(id)
const fields = ['nodes','links','users']
const format = x => +x.toFixed(2)
const online = location.protocol === 'http:'
let historyRows = []
let customers = []
try { historyRows = JSON.parse(localStorage.getItem('networkHistory')) || [] } catch {}

function clearResult() {
    for (const id of ['optimistic','realistic','total']) el(id).textContent='—'
    for (const id of ['chart','speeds','error','networkSummary']) el(id).textContent=''
}
function read() {
    const data = {}
    for (const id of fields) {
        data[id] = el(id).value.split(/\n/).filter(s=>s.trim()).map(s=>s.trim().split(/\s+/).map(Number))
    }
    validate(data)
    data.limited = el('limit').checked
    return data
}
function load(data) {
    validate(data)
    for (const id of fields) el(id).value=data[id].map(row=>row.join(' ')).join('\n')
    el('limit').checked=!!data.limited
    clearResult()
}
function draw({nodes,links,users},result) {
    const degrees = nodeDegrees({nodes,links})
    const triples = [...degrees.values()].filter(d=>d===3).length
    el('networkSummary').textContent =
        `Узлов — ${nodes.length} · линий — ${links.length} · абонентов — ${users.length} · узлов степени 3 — ${triples} из ${nodes.length}`
    const layers = [...new Set(nodes.map(n=>n[1]))].sort((a,b)=>a-b)
    const cols = layers.map(k=>nodes.filter(n=>n[1]===k))
    const h = Math.max(320,users.length*44,...cols.map(c=>c.length*95))
    const w = cols.length*222+160
    const pos = new Map()
    let shapes='', paths=''
    cols.forEach((col,i)=>col.forEach(([id,layer,cap],j)=>{
        const x=65+i*222, y=(j+0.5)*h/col.length
        pos.set(id,[x,y])
        const used=result.ports[nodes.findIndex(n=>n[0]===id)]
        shapes += `<g data-node="${id}"><title>Изменить мощность узла ${id}</title><rect x="${x-52}" y="${y-32}" width="104" height="64" rx="11" fill="${layer?'#163a57':'#08695e'}"/>
        <text x="${x}" y="${y-13}" fill="white">${layer?'Узел':'Шлюз'} ${id}</text>
        <text x="${x}" y="${y+3}" fill="white">Степень ${degrees.get(id)}</text>
        <text x="${x}" y="${y+19}" fill="white">${format(used)}/${cap}</text></g>`
    }))
    const maxCap = Math.max(1,...links.map(row=>row[2]))
    function line([x,y],[a,b],flow,cap,index) {
        const label = Number.isInteger(index)
        if (label) paths += `<g data-link="${index}"><title>Изменить линию ${links[index][0]} → ${links[index][1]}</title>`
        const color = flow<0.00001?'#c6d3dc':flow>=cap*.9?'#d46828':'#149482'
        paths += `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${label ? 1+4*cap/maxCap : 1.5}"/>`
        if (label) paths += `<text x="${(x+a)/2}" y="${(y+b)/2-4}" stroke="white" stroke-width="4" paint-order="stroke">${format(flow)}/${cap}</text></g>`
    }
    links.forEach(([a,b,c],i)=>line(pos.get(a),pos.get(b),result.lines[i],c,i))
    users.forEach(([id,k,,request],i)=>{
        const y=(i+.5)*h/users.length
        line(pos.get(k),[w-150,y],result.flows[i],request,false)
        shapes += `<text x="${w-75}" y="${y+4}">А${id} · ${format(result.flows[i])}</text>`
    })
    el('chart').innerHTML=`<svg width="${w}" height="${h}" font-size="12" text-anchor="middle">${paths+shapes}</svg>`
    el('speeds').innerHTML='<table><tr><th>Абонент</th><th>Личный максимум</th><th>Вместе</th></tr>'+
        users.map(([id],i)=>`<tr><td>${id}</td><td>${format(result.best[i])}</td><td>${format(result.flows[i])}</td></tr>`).join('')+'</table>'
}
el('chart').onclick = event=>{
    const item=event.target.closest('[data-node],[data-link]')
    if (!item) return
    const data=read()
    const node=item.hasAttribute('data-node')
    const row=node ? data.nodes.find(n=>n[0]===Number(item.dataset.node)) : data.links[item.dataset.link]
    const name=node ? 'Узел '+row[0] : 'Линия '+row[0]+' → '+row[1]
    const value=prompt(name+' — пропускная способность, Мбит/с',row[2])
    if (value===null) return
    if (!/^\d+$/.test(value.trim()) || Number(value)>10000000) {
        el('error').textContent='Введите целое число от 0 до 10 000 000'
        return
    }
    row[2]=Number(value)
    load(data)
    calculate()
}

function showHistory() {
    el('history').replaceChildren()
    for (const item of historyRows) {
        const p=document.createElement('p')
        const btn=document.createElement('button')
        btn.textContent='Открыть'
        btn.onclick=()=>{load(item.data);calculate(false)}
        p.append(btn,' '+ item.time+' · '+item.values.join(' / '))
        el('history').append(p)
    }
}
async function calculate(save=true) {
    clearResult()
    try {
        const data=read()
        const result=solve(data,data.limited)
        const keys=['optimistic','realistic','total']
        const values=keys.map(k=>format(result[k]))
        keys.forEach((k,i)=>el(k).textContent=values[i])
        draw(data,result)
        if (!save) return
        const entry={time:new Date().toLocaleString('ru'),data,values}
        historyRows=[entry,...historyRows].slice(0,20)
        showHistory()
        try {localStorage.setItem('networkHistory',JSON.stringify(historyRows))} catch {}
        if (online && !(await fetch('/history',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(entry)})).ok)
            throw Error('Не удалось сохранить в PostgreSQL')
    } catch(e) {el('error').textContent=e.message}
}
function generate() {
    const count=+el('count').value, n=+el('size').value
    if (![el('count'),el('size')].every(x=>x.value && x.reportValidity())) return
    const nodes=[],links=[],users=[]
    const mid=Math.ceil((n-3)/2)
    for (let i=1;i<=n;i++) {
        const layer=i<=3?0:i<=3+mid?1:2
        nodes.push([i,layer,layer?2000:5000,layer?0:5000])
        if (!layer) continue
        const prev=nodes.filter(x=>x[1]===layer-1)
        const j=(i-4)%prev.length
        const other=(j+1+Math.floor(Math.random()*(prev.length-1)))%prev.length
        for (const p of new Set([j,other]))
            links.push([prev[p][0],i,500+500*Math.floor(Math.random()*3)])
    }
    const profiles={Mini:[5,50],Middle:[10,100],Maxi:[20,200]}
    for (let i=0;i<count;i++) {
        const [id,tariff]=customers[i] || [i+1,['Mini','Middle','Maxi'][i%3]]
        users.push([id,4+mid+i%(n-3-mid),...profiles[tariff]])
    }
    load({nodes,links,users})
    calculate()
}
el('random').onclick=generate
el('run').onclick=()=>calculate()
el('degreeDemo').onclick=()=>{load(degreeThreeExample());calculate()}
el('demo').onclick=()=>{load(example());calculate()}
for (const id of [...fields,'limit']) el(id).oninput=clearResult
el('upload').onchange=async event=>{
    try {load(JSON.parse(await event.target.files[0].text()));calculate()}
    catch(e) {el('error').textContent=e.message}
    event.target.value=''
}
el('save').onclick=()=>{
    try {
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:'application/json'}))
        a.download='network.json'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    } catch(e) {el('error').textContent=e.message}
}
async function start() {
    if (online) {
        try {
            const info=await (await fetch('/history')).json()
            customers=info.customers
            historyRows=info.history
            el('mode').textContent='PostgreSQL'
        } catch {el('mode').textContent='Нет связи с PostgreSQL'}
    }
    showHistory()
    load(example())
    calculate(false)
}
start()
