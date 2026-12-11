import kaplay from "kaplay";

const k = kaplay({
    debugKey: 'w',
    width: 180,
    height: 320,
    scale: 4,
    letterbox: true,
    // isso pode ajudar para as partes fora do jogo:
    // background:
});

setLayers(["background", "game", "ui"], "game")

k.loadRoot("./"); // A good idea for Itch.io publishing later
k.loadSprite('backgroundPrototype', "images/backgroundPrototype.png")
k.loadSprite("catHead", "sprites/catHead.png");
k.loadSprite("catBody", "sprites/catBody.png");
k.loadSprite("catBum", "sprites/catBum.png");

var isGameRunning = false
var runTime = 0
var cucumberEvent = false
var cutsceneLoaded = false

//mudei para verificar se o gato está se movendo para a direita ou esquerda, e usar o valor no calculo diretamente
var movementDirection = 1

var catWidth = 128
var spriteScale = 0.75
var visualWidth = catWidth * spriteScale

var visualOffset = (catWidth - visualWidth) / 2

var speed = 50
var level = 1
var earlierBlock = []
var placingBlock = false
var gameOver = false
var segmentSize = 15



const blockHeight = 24
const minWidth = 64 * spriteScale
const errorMargin = 1


// para mudar o gato, é aqui que faz, e muda os blocos tbm

function drawCat(obj, length, from = 0, to = length) 
{
    const parts = []
    for (let x = 32; x< length; x += segmentSize) 
    {
        parts.push({name : "catBody", x, size : segmentSize, shown: Math.min(segmentSize, length - 32 - x)})
    }
    parts.push({name : "catHead", x: 0, size : 32, shown: 32})
    parts.push({name : "catBum", x: length - 32, size : 32, shown: 32})
    for (const part of parts) 
    {
        const start = Math.max(from, part.x)
        const end = Math.min(to, part.x + part.shown)
        if (end <= start) continue
        
            obj.add([
                pos(start - from, 0),
                sprite(part.name, 
                    {
                        quad: k.quad((start - part.x) / part.size, 0, (end - start) / part.size, 1)
                    })
                ])
        
    }
}

function buildCat(obj, w) {
    [...obj.children].forEach((limb) => k.destroy(limb))
    drawCat(obj, w / spriteScale)
}

//I'm sorry, little one 
//xD
function sliceCat(x, y, catWidth, offset, sliceWidth)
{
    const piece = add([
        pos(x + offset, y),
        scale(spriteScale)
    ])
    drawCat(piece, catWidth / spriteScale, offset / spriteScale, (offset + sliceWidth) / spriteScale)
    return piece
}

function fall(obj) 
{
    obj.use(k.move(k.DOWN, 200))
    obj.use(k.offscreen({destroy: true}))
}

//Efeito de squash / stretch para ficar mais responsivo

function squash(obj, w, squashX = true, ammount = 0.25)
{
    obj.squashTween?.cancel()

    const x = obj.pos.x
    const y = obj.pos.y

    obj.squashTween = tween(0,1, 0.4, (t) => {
        const wobble = Math.sin(t * Math.PI * 3) * (1-t) * ammount
        const sX = squashX ? 1 + wobble : 1 
        const sY = 1 - wobble

        obj.scale = vec2(spriteScale * sX, spriteScale * sY)
        if(squashX) 
        {
            obj.pos.x = x + w * (1 - sX) / 2
        }
        obj.pos.y = y + blockHeight * (1 - sY)
    })
}

function placeBlock() {
    const y = height() - blockHeight * level
    let x = cat.pos.x
    let width = visualWidth
    let offset = 0
    if (level > 1) {
        const previousBlock = earlierBlock

        if (Math.abs(x - previousBlock.x) <= errorMargin) {
            x = previousBlock.x
        }
        else {
            const left = Math.max(x, previousBlock.x)
            const right = Math.min(x + width, previousBlock.x + previousBlock.width)
            const overlap = right - left
            if (overlap < minWidth) {
                fall(sliceCat(x,y,width, 0, width))
                gameOver = true
                cat.hidden = true
                gameOver = true
                isGameRunning = false
                return false
            }
            if (x < left) {
                fall(sliceCat(x, y, width, 0, left - x))
            }
            if (x + width > right) {
                fall(sliceCat(x,y,width, right - x, x + width - right))
            }
            offset = left - x
            x = left
            width = overlap
        }
    }
    const placed = sliceCat(x - offset, y, visualWidth, offset, width)
    squash(placed, width)
    earlierBlock = { x, width : width }
    visualWidth = width
    buildCat(cat, width)
    level++
    cat.pos.y = height() - blockHeight * level - 3
    squash(cat, width, false, -0.25)
    if (level % 5 === 0)
    {
        speed *= 1.1
    } 
    return true
}
let cat

scene("game", () => {
    isGameRunning = true
    movementDirection = 1
    visualWidth = catWidth * spriteScale
    speed = 50
    level = 1
    earlierBlock = []

    const gameBackground = add([
        sprite("backgroundPrototype"), 
        layer("background"), 
        pos(0, -1400 + height()),
        fixed()
    ])

    onUpdate(() => {
        runTime += 1
        debug.log(runTime)

        if (runTime >= 2000) {

        }
    })

    setCamPos(center())
    onUpdate(() => {
        const targetY = Math.min(height() / 2, cat.pos.y + 12)
        setCamPos(width() / 2, lerp(getCamPos().y, targetY,0.1))
    })
    cat = add([pos(24, height() - 24), scale(spriteScale), anchor('topleft')])
    buildCat(cat, visualWidth)
    
    // We will be using metric in this game!
    //the cat will be 0.25m
    const pixelsPerMeter = blockHeight * 4
    const fleeDist = 0.5 
    const fleeDistances = [2, 5, 10]
    let fleeIndex = 0
    //where the treat resides
    let treatY = height () - 3 * pixelsPerMeter

    const treat = add([
        k.rect(24,24,{radius :4}),
        color('#ff0000'),
        anchor('bot'),
        pos(width() / 2, treatY)
    ])

    // says how far from the treat you are, bc right now it's a guessing game, and it's not good
    const distText = add([
        text("", { size: 10 }),
        pos(6 , 6),
        //makes it not move, theres already stuff that uses fixed, but I didnt do anything with it
        fixed(),
        layer('ui')
    ])

    function metersTo(y){
        const towerTop = height() - blockHeight * (level-1)
        return Math.max(0, (towerTop - y) / pixelsPerMeter)
    }

    function flee(meters){
        treatY -= meters * pixelsPerMeter
        tween(treat.pos.y, treatY, 0.8, (y) => treat.pos.y = y, easings.easeOutBack ) 
    }

    function checkTreat(){
        if (fleeIndex < fleeDistances.length && metersTo(treatY) <= fleeDist)
        {
            flee(fleeDistances[fleeIndex])
            fleeIndex++    
        }
        else if (metersTo(treatY) === 0)
        {
            isGameRunning = false
            cat.hidden = true
            add([text('You got it!', {size:16}), anchor('center'), pos(center()), fixed(), layer('ui')])
        }
    }
    onUpdate(()=>{
        distText.text=`${metersTo(treat.pos.y).toFixed(2)}`
    })

    onKeyPress("space", () => {
        if (isGameRunning) {
            const sucess = placeBlock()
            if (sucess === false) {
                const gameOverFlavorText = [
                    "Cat got too small :(",
                    "Your entire tower's gone :("
                ]

                const gameOverCard = add([
                    k.rect(150, 160, {radius: 5}),
                    outline(1, Color.fromHex('#ffffff')),
                    anchor('center'),
                    color('#783aa1'),
                    pos(width() - 90, -160 + height()),
                    fixed(),
                    opacity(1),
                    area(),
                ])

                const gameOverCardTitle = add([
                    text('GAME OVER', {
                        size: 16,
                        textAlign: 'center'
                    }),
                    pos(width() - 90, -210 + height()),
                    anchor('center')
                ])
                
                const gameOverCardText = add([
                    text(gameOverFlavorText[0], {
                        size: 8,
                        textAlign: 'center'
                    }),
                    pos(width() - 90, -180 + height()),
                    anchor('center')
                ])
                
                const playAgainButton = gameOverCard.add([
                    k.rect(70, 20, {radius: 5}),
                    outline(1, Color.fromHex('#ffffff')),
                    anchor('center'),
                    color('#b16fdd'),
                    pos(0, 10),
                    area(),
                ])
                
                const playAgainButtonText = playAgainButton.add([
                    text("Play Again", {
                        size: 10,
                        textAlign: 'center'
                    }),
                    pos(0, 0),
                    anchor('center')
                ])

                const goToMenu = gameOverCard.add([
                    k.rect(70, 20, {radius: 5}),
                    outline(1, Color.fromHex('#ffffff')),
                    anchor('center'),
                    color('#b16fdd'),
                    pos(0, 40),
                    area(),
                ])
                
                const goToMenuText = goToMenu.add([
                    text("Go to Menu", {
                        size: 10,
                        textAlign: 'center'
                    }),
                    pos(0, 0),
                    anchor('center')
                ])

                playAgainButton.onClick(() => {
                    //destroy(allcats)

                    //isGameRunning = true
                })

                goToMenu.onClick(() => {
                    go('menu')
                })
            }

            if (cat.pos.y + 12 < height()/2) {
                gameBackground.pos.y = gameBackground.pos.y + 12
                if (-gameBackground.pos.y <= 1123 - height()/2) {
                        // TO-DO
                        // Colocar aqui o evento do petisco, talvez criar uma variavel global, sla
                } 
            }
            else{
                checkTreat()
            }
        }
        
        
    })

    onUpdate(() => {
        if (!isGameRunning) return
        cat.pos.x += speed * movementDirection * dt()
      
        if (cat.pos.x + visualWidth >= width()) {
            cat.pos.x = width() - visualWidth
            
            movementDirection = -1
        }
        if (cat.pos.x <= 0) {
            cat.pos.x = 0
            movementDirection = 1
        }
    })
})

scene("menu", () => {

    var outlineColor = Color.fromHex('#ffffff')
    var buttonColor = '#b16fdd'

    const background = add([
        k.rect(180, 320),
        color('#411e70'),
        layer('background'),
        pos(0, 0)
    ])

    const playButton = add([
        k.rect(40, 20, {radius: 5}),
        outline(1, outlineColor),
        anchor('center'),
        color(buttonColor),
        pos(),
        area(),
    ])

    playButton.pos = center()

    const playButtonText = add([
        text("Play", {
            size: 10,
        }),
        pos(playButton.pos),
        anchor('center'),
        color('#ffffff')
    ])

    const settingsButton = add([
        k.rect(60, 20, {radius: 5}),
        outline(1, outlineColor),
        anchor('center'),
        color('#b16fdd'),
        pos(),
        area(),
    ])

    settingsButton.pos = vec2(width() - 40, height() - 20)

    const settingsButtonText = add([
        text("Settings", {
            size: 10,
        }),
        pos(settingsButton.pos),
        anchor('center'),
        color('#ffffff')
    ])

    playButton.onClick(()=>{
        go('cutscene0')
        //go("cutscene", 0)
    })

    settingsButton.onClick(() => {
        const settingsCard = add([
            k.rect(150, 200, {radius: 5}),
            outline(1, outlineColor),
            anchor('center'),
            color(buttonColor),
            pos(center()),
            opacity(1),
            area(),
        ])

        settingsCard.fadeIn(0.2)

        settingsCard.onClick(() => {
            destroy(settingsCard)
        })
    })
})
const cutsceneText = [
    "When granny goes to sleep...",
    "The little cats unite to get the treat...",
    "'Lets make a tower to get to the treat!'",
]

function startWriting(dialog, txt) {
    txt.letterCount = 0;
    txt.text = dialog;
    const passos = dialog.length;

    const writing = loop(0.05, () => {
        const passo = txt.letterCount + 1
        if(passo > passos) { 
            writing.cancel();
            return
        }

        txt.letterCount = passo
    });
}

const nextScene = (index) => go(`cutscene${++index}`)
    

cutsceneText.forEach((dialog, index) => {
    
    scene(`cutscene${index}`, () => {
        cutsceneLoaded = true

        if (cutsceneText.length - 1 == index) {
            isGameRunning = true
            onKeyPress(() => go('game'))
            onClick(() => go('game'))
        }

        add([k.rect(180, 320), color('#411e70')])
        add([k.rect(180, 180), pos(center()), anchor('center'), color('#b16fdd')])

        const cutsceneText1 = add([
            text("", {
                size: 8,
                width: width() - 32,
                align: 'center',
                transform: (idx, ch) => {
                    return {
                        opacity: idx < cutsceneText1.letterCount ? 1 : 0,
                    };
                }
            }),
            pos(10, 280), 
            {
                letterCount: 0
            }
        ])

        startWriting(dialog, cutsceneText1)

        if (cutsceneText.length - 1 != index) {
            onKeyPress(() => nextScene(index))
            onClick(() => nextScene(index))
        }
        
    })
})


function start() {
    go("menu", {})
}

start()


/* const catBody1 = cat.add([
    rect(32, 32),
    pos(32, 0),
    area(),
    
])

const catBody2 = cat.add([
    rect(32, 32),
    pos(64, 0),
    area(),
]) */



/* scene("cutscene", (index) => {
    add([k.rect(180, 320), color('#411e70')])
    add([k.rect(180, 180), pos(center()), anchor('center'), color('#b16fdd')])
    const line = add([text("", { size: 8, width: width() - 20 }), pos(10, 280)])

    let count = 0
    loop(0.05, () => {
        count++
        line.text = cutsceneText[index].slice(0, count)
    })

    function next() {
        if (index + 1 < cutsceneText.length) go("cutscene", index + 1)
        else go("game")
    }
    onKeyPress(next)
    onClick(next)
})

go("menu") */
