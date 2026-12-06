/* RoboLab breadboard model: continuous rails, 22 columns, isolated upper/lower strips. */
(function(root){
"use strict";
function hole(id){const m=/^([a-j]|[+-])(\d+)$/.exec(id);if(!m||+m[2]<1||+m[2]>22)throw Error("Geçersiz delik: "+id);const r=m[1],n=+m[2];return {x:320+n*18,y:r==="+"?65:r==="-"?300:100+(r.charCodeAt(0)-97)*17+(r>="f"?25:0),group:r==="+"||r==="-"?r:(r<="e"?"upper":"lower")+n};}
function validate(wires,parts){const parent=new Map();function find(a){if(!parent.has(a))parent.set(a,a);if(parent.get(a)!==a)parent.set(a,find(parent.get(a)));return parent.get(a)}function join(a,b){parent.set(find(a),find(b))}function node(a){return /^(?:[a-j]|[+-])\d+$/.test(a)?hole(a).group:a}for(const [a,b] of wires)join(node(a),node(b));const errors=[];if(find("5V")===find("GND"))errors.push("Besleme kısa devresi");for(const p of parts){const groups=p.pins.map(a=>find(node(a)));if(new Set(groups).size!==groups.length)errors.push(p.name+": uçlar kısa devre");}return {ok:!errors.length,errors,connected:(a,b)=>find(node(a))===find(node(b))};}
root.RoboBreadboard={hole,validate};
})(typeof globalThis!=="undefined"?globalThis:this);
