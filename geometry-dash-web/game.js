const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

let gravity = 0.6;
let jumpForce = -12;
let scrollSpeed = 5;

let mouse = {x:0,y:0,click:false,clicked:false};
let keys = {};

document.addEventListener("keydown", e=>keys[e.code]=true);
document.addEventListener("keyup", e=>keys[e.code]=false);

canvas.addEventListener("mousemove", e=>{
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
});

canvas.addEventListener("mousedown", ()=>{
    if(!mouse.click) mouse.clicked = true;
    mouse.click = true;
});

canvas.addEventListener("mouseup", ()=>mouse.click=false);

// ---------------- BOTÓN ----------------
function button(text,x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);

    ctx.fillStyle="black";
    ctx.font="25px Arial";
    ctx.fillText(text,x+15,y+32);

    if(mouse.x>x && mouse.x<x+w && mouse.y>y && mouse.y<y+h && mouse.clicked){
        return true;
    }
    return false;
}

// ---------------- SKINS ----------------
let skins = ["anthony","sejad","adnan","pablo","agaba","riley"];
let skinImgs = {};

skins.forEach(s=>{
    let img = new Image();
    img.src = "skins/"+s+".png";
    skinImgs[s]=img;
});

let currentSkin = 0;

// ---------------- PLAYER ----------------
class Player{
    constructor(){
        this.x=120;
        this.y=H-120;
        this.size=35;
        this.velY=0;
        this.onGround=false;
        this.rotation=0;
        this.wave=false;
        this.trail=[];
    }

    jump(){
        if(this.onGround){
            this.velY=jumpForce;
            this.onGround=false;
        }
    }

    update(){
        if(this.wave){
            let speed = 5;

            if(keys["Space"]) this.y-=speed;
            else this.y+=speed;

            this.rotation += 10;

            // trail
            this.trail.push({x:this.x+this.size, y:this.y+this.size/2, life:20});

            for(let p of this.trail){
                p.x -= scrollSpeed;
                p.life--;
            }

            this.trail = this.trail.filter(p=>p.life>0);
            return;
        }

        this.velY+=gravity;
        this.y+=this.velY;

        let ground=H-80;

        if(this.y>=ground-this.size){
            this.y=ground-this.size;
            this.velY=0;
            this.onGround=true;
        }

        if(keys["Space"]) this.jump();

        if(!this.onGround) this.rotation+=8;
    }

    draw(){
        if(this.wave){
            for(let i=0;i<this.trail.length-1;i++){
                let p1=this.trail[i];
                let p2=this.trail[i+1];

                ctx.strokeStyle="cyan";
                ctx.lineWidth=3;
                ctx.beginPath();
                ctx.moveTo(p1.x,p1.y);
                ctx.lineTo(p2.x,p2.y);
                ctx.stroke();
            }

            ctx.fillStyle="cyan";
            ctx.beginPath();
            ctx.moveTo(this.x,this.y);
            ctx.lineTo(this.x,this.y+this.size);
            ctx.lineTo(this.x+this.size,this.y+this.size/2);
            ctx.fill();
            return;
        }

        ctx.save();
        ctx.translate(this.x+this.size/2,this.y+this.size/2);
        ctx.rotate(this.rotation*Math.PI/180);

        let img = skinImgs[skins[currentSkin]];
        if(img && img.complete){
            ctx.drawImage(img,-this.size/2,-this.size/2,this.size,this.size);
        }else{
            ctx.fillStyle="cyan";
            ctx.fillRect(-this.size/2,-this.size/2,this.size,this.size);
        }

        ctx.restore();
    }

    waveHitbox(){
        return {
            x: this.x + this.size - 5,
            y: this.y + this.size/2 - 5,
            w: 10,
            h: 10
        };
    }
}

// ---------------- SPIKE ----------------
class Spike{
    constructor(x,level){
        this.x=x;
        this.h = (level==="level2") ? 90 : 70;
    }

    update(){this.x-=scrollSpeed;}

    draw(){
        ctx.fillStyle="red";
        ctx.beginPath();
        ctx.moveTo(this.x,H-80);
        ctx.lineTo(this.x+20,H-80-this.h);
        ctx.lineTo(this.x+40,H-80);
        ctx.fill();
    }

    hit(p){
        return(
            p.x < this.x+40 &&
            p.x+p.size > this.x &&
            p.y < H-80 &&
            p.y+p.size > H-80-this.h
        );
    }
}

// ---------------- ROMBO ----------------
class Diamond{
    constructor(x){
        this.x=x;
        this.size=140;
        this.top=Math.random()<0.5;
    }

    update(){this.x-=scrollSpeed;}

    draw(){
        ctx.fillStyle="red";

        let centerY = this.top ? 80 : H-80;

        ctx.beginPath();
        ctx.moveTo(this.x,centerY);
        ctx.lineTo(this.x+70,centerY+70);
        ctx.lineTo(this.x+140,centerY);
        ctx.lineTo(this.x+70,centerY-70);
        ctx.fill();
    }

    hit(p){
        let hb = p.wave ? p.waveHitbox() : {x:p.x,y:p.y,w:p.size,h:p.size};

        // 🔥 AHORA SOLO COLISIONA CERCA DEL ROMBO REAL
        let centerY = this.top ? 80 : H-80;

        return(
            hb.x < this.x+this.size &&
            hb.x+hb.w > this.x &&
            hb.y < centerY+80 &&
            hb.y+hb.h > centerY-80
        );
    }
}

// ---------------- LEVEL ----------------
let objects=[];

function loadLevel(type){
    objects=[];
    let x=600;

    let count = (type==="wave") ? 45 : 30;

    for(let i=0;i<count;i++){
        let gap;

        if(type==="level2"){
            gap = Math.random()*120 + 260;
        }else{
            gap = Math.random()*120 + 220;
        }

        x+=gap;

        if(type==="wave") objects.push(new Diamond(x));
        else objects.push(new Spike(x,type));
    }
}

// ---------------- GAME ----------------
let state="menu";
let player=new Player();
let currentLevel="level1";

// ---------------- RESET ----------------
function reset(level){
    player=new Player();
    currentLevel=level;
    player.wave=(level==="wave");
    loadLevel(level);
    state="play";
}

// ---------------- LOOP ----------------
function loop(){

    ctx.fillStyle="black";
    ctx.fillRect(0,0,W,H);

    if(state==="menu"){
        ctx.fillStyle="white";
        ctx.font="40px Arial";
        ctx.fillText("GEOMETRY DASH",250,100);

        if(button("LEVEL 1",300,170,300,50,"green")) reset("level1");
        if(button("LEVEL 2",300,240,300,50,"purple")) reset("level2");
        if(button("WAVE",300,310,300,50,"red")) reset("wave");

        if(button("SKINS",300,380,300,50,"yellow")){
            state="skins";
        }
    }

    if(state==="skins"){
        ctx.fillStyle="white";
        ctx.font="40px Arial";
        ctx.fillText("SELECT SKIN",280,100);

        let name = skins[currentSkin];

        ctx.font="30px Arial";
        ctx.fillText(name.toUpperCase(),370,300);

        let img = skinImgs[name];
        if(img && img.complete){
            ctx.drawImage(img,400,150,100,100);
        }

        if(button("<",250,200,80,60,"gray")){
            currentSkin = (currentSkin - 1 + skins.length) % skins.length;
        }

        if(button(">",570,200,80,60,"gray")){
            currentSkin = (currentSkin + 1) % skins.length;
        }

        if(button("BACK",350,360,200,60,"orange")){
            state="menu";
        }
    }

    if(state==="play"){
        ctx.fillStyle="#111";
        ctx.fillRect(0,H-80,W,80);

        if(player.wave){
            ctx.fillStyle="red";
            ctx.fillRect(0,0,W,10);
            ctx.fillRect(0,H-10,W,10);
        }

        player.update();
        player.draw();

        for(let o of objects){
            o.update();
            o.draw();

            if(o.hit(player)){
                state="over";
            }
        }

        if(player.wave){
            if(player.y < 10 || player.y+player.size > H-10){
                state="over";
            }
        }

        // 🏁 COMPLETADO
        if(objects.length && objects.every(o => o.x < -100)){
            state="complete";
        }
    }

    if(state==="over"){
        ctx.fillStyle="red";
        ctx.font="50px Arial";
        ctx.fillText("GAME OVER",300,150);

        if(button("RETRY",350,250,200,60,"yellow")){
            reset(currentLevel);
        }

        if(button("MENU",350,330,200,60,"orange")){
            state="menu";
        }
    }

    if(state==="complete"){
        ctx.fillStyle="green";
        ctx.font="50px Arial";
        ctx.fillText("LEVEL COMPLETE!",220,150);

        if(button("MENU",350,260,200,60,"yellow")){
            state="menu";
        }
    }

    mouse.clicked=false;
    requestAnimationFrame(loop);
}

loop();