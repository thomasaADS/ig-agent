/* The big ones: every world has a boss of its own, and the story goes through all of them.
   id: its model in assets/, name: key of its name, k: how much larger it is shown, w and l: half width and half length for hits, tall: height, y: where its
   underside is, from: how far below or above it starts, z: how far ahead it stays, sway and pace: how it moves across the road,
   r: how far its nose is from its middle, for the one that charges, hp: strength, acts: its attacks in turn, col: colour of its beam, wreck: colour of the pieces. */
export const BOSS={
  coast:{id:'heli',name:'boss',k:1.5,w:2.6,l:3,tall:3.4,y:3.6,from:0,z:-25,sway:5,pace:.7,hp:1,acts:['aim','aim','aim','fan'],col:'#ff7a1c',wreck:'#39424a'},
  dirt:{id:'scorpion',name:'bScorpion',k:1.75,w:3.5,l:7.5,tall:11.2,y:0,from:-7,z:-24,sway:2.8,pace:.8,hp:1.1,acts:['aim','charge','mines','aim','fan'],col:'#ff7a1c',wreck:'#7a4a2a',r:9.4},
  sea:{id:'shark',name:'bShark',k:1.85,w:3.3,l:9,tall:8.5,y:-0.3,from:-6,z:-27,sway:3.4,pace:.9,hp:1.1,acts:['charge','aim','fan','charge','mines'],col:'#6fd3ff',wreck:'#2c4258',r:12.3},
  ice:{id:'mammoth',name:'bMammoth',k:1.6,w:3.5,l:7.5,tall:12,y:0,from:-7,z:-24,sway:2.6,pace:.6,hp:1.25,acts:['wall','aim','charge','wall','fan'],col:'#7ff3ff',wreck:'#c9dcea',r:9.5},
  air:{id:'zeppelin',name:'bZeppelin',k:1.6,w:4.2,l:11,tall:11.8,y:0,from:14,z:-30,sway:2.8,pace:.5,hp:1.25,acts:['fan','aim','mines','fan','aim'],col:'#ff7a1c',wreck:'#5b1f2a'},
  lava:{id:'titan',name:'bTitan',k:1.4,w:4.4,l:4,tall:13.4,y:-1.2,from:-10,z:-21,sway:2.4,pace:.5,hp:1.35,acts:['rain','beam','aim','rain','fan'],col:'#ff8a1c',wreck:'#3a2a26'},
  space:{id:'mothership',name:'bMother',k:1.35,w:5,l:6,tall:6.8,y:2.4,from:16,z:-25,sway:2.6,pace:.55,hp:1.5,acts:['beam','fan','aim','beam','mines'],col:'#ff4fd8',wreck:'#4a3a66'},
  jungle:{id:'dragon',name:'bDragon',k:1.65,w:4.4,l:6,tall:8.6,y:0,from:-9,z:-23,sway:2.6,pace:.7,hp:1.3,acts:['fan','charge','rain','aim','beam'],col:'#7dff4f',wreck:'#6d7466',r:8},
  neon:{id:'mecha',name:'bMecha',k:1.4,w:4,l:3.4,tall:13.3,y:0,from:22,z:-23,sway:3.4,pace:.8,hp:1.4,acts:['aim','beam','fan','mines','beam'],col:'#ff2fa8',wreck:'#22304a'},
  canyon:{id:'dragon',name:'bDragon',k:1.65,w:4.4,l:6,tall:8.6,y:0,from:-9,z:-23,sway:2.6,pace:.7,hp:1.3,acts:['fan','charge','aim','beam','mines'],col:'#7dff4f',wreck:'#6d7466',r:8},
  fleet:{id:'gunship',name:'bGun',k:1.5,unit:9,turn:Math.PI/2,w:4.6,l:7,tall:7,y:.6,from:-14,z:-27,sway:2.6,pace:.5,hp:1.35,acts:['fan','aim','beam','mines','fan'],col:'#3ff2d8',wreck:'#5a5048'},
  thunder:{id:'eagle',name:'bEagle',k:1.5,unit:9.4,w:5.4,l:5,tall:8,y:0,from:18,z:-25,sway:3.2,pace:.9,hp:1.3,acts:['beam','charge','fan','aim','beam'],col:'#58c8ff',wreck:'#2c3440',r:7},
  skyline:{id:'mecha',name:'bMecha',k:1.4,w:4,l:3.4,tall:13.3,y:-3,from:22,z:-23,sway:3.4,pace:.8,hp:1.4,acts:['aim','beam','fan','mines','beam'],col:'#ff2fa8',wreck:'#22304a'}};
/* the chapters in order; every one ends with the boss of its world. mates: how many drivers stand between us and the boss */
export const STORY=[{at:'coast',mates:4},{at:'dirt',mates:5},{at:'sea',mates:5},{at:'ice',mates:6},{at:'air',mates:6},{at:'lava',mates:7},{at:'space',mates:8}];
export const starsFor=hits=>hits<2?3:hits<4?2:1;
