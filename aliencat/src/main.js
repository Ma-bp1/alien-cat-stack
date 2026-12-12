import kaplay from "kaplay";

const k = kaplay({
    debugKey: 'w',
    width: 180,
    height: 320,
    scale: 4,
    scale: 4,
    letterbox: true,
    // isso pode ajudar para as partes fora do jogo:
    // background:
});

setLayers(["background", "game", "ui"], "game")

k.loadRoot("./"); // A good idea for Itch.io publishing later
k.loadSprite('background', "images/background.png")
k.loadSprite("catHead", "sprites/catHead.png");
k.loadSprite("catBody", "sprites/catBody.png");
k.loadSprite("catBum", "sprites/catBum.png");
k.loadSprite('cutscene1', 'images/cutscene1.png')
k.loadSprite('cutscene2', 'images/cutscene2.png')
k.loadSprite('cucumber', 'sprites/pickle.png')
k.loadSprite('cucumberBubble', 'sprites/cucumberBubble.png')
k.loadSound('clickSFX', 'sounds/clickSFX.mp3')
k.loadSprite("heartEmpty", "sprites/noHeart.png")
k.loadSprite("heartHalf", "sprites/heartHalf2.png")
k.loadSprite("heartFull", "sprites/heartFull.png")

var isGameRunning = false
var runTime = 0
var cucumberEvent = false
var canCucumberFall = false
var chanceOfCucumber = undefined
var cucumberSpeed = 3
var cutsceneLoaded = false
const maxHealth = 6
var health = 6
var warningActive = false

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
const minWidth = 32 * spriteScale
const errorMargin = 1


// para mudar o gato, é aqui que faz, e muda os blocos tbm

function drawCat(obj, length, from = 0, to = length) {
    const parts = []
    for (let x = 32; x < length; x += segmentSize) {
        parts.push({ name: "catBody", x, size: segmentSize, shown: Math.min(segmentSize, length - 32 - x) })
    }
    parts.push({ name: "catBum", x: length - 32, size: 32, shown: 32 })
    parts.push({ name: "catHead", x: 0, size: 32, shown: 32 })
    for (const part of parts) {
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
function sliceCat(x, y, catWidth, offset, sliceWidth) {
    const piece = add([
        pos(x + offset, y),
        scale(spriteScale)
    ])
    drawCat(piece, catWidth / spriteScale, offset / spriteScale, (offset + sliceWidth) / spriteScale)
    return piece
}

function fall(obj) {
    obj.use(k.move(k.DOWN, 200))
    obj.use(k.offscreen({ destroy: true }))
}

//Efeito de squash / stretch para ficar mais responsivo

function squash(obj, w, squashX = true, ammount = 0.25) {
    obj.squashTween?.cancel()

    const x = obj.pos.x
    const y = obj.pos.y

    obj.squashTween = tween(0, 1, 0.4, (t) => {
        const wobble = Math.sin(t * Math.PI * 3) * (1 - t) * ammount
        const sX = squashX ? 1 + wobble : 1
        const sY = 1 - wobble

        obj.scale = vec2(spriteScale * sX, spriteScale * sY)
        if (squashX) {
            obj.pos.x = x + w * (1 - sX) / 2
        }
        obj.pos.y = y + blockHeight * (1 - sY)
    })
}

var lastBlock = null
function makeBlock(x, y, w, fullWidth = w, offset = 0) {
    const visual = sliceCat(x - offset, y, fullWidth, offset, w)
    const hitbox = add([
        k.rect(w, blockHeight),
        pos(x, y),
        anchor("topleft"),
        area(),
        color('#ffffff'),
        opacity(0),
        "tower"
    ])
    return { visual, hitbox, x, y, width : w }
}

function restoreFullSize()
{
    const full = catWidth * spriteScale

    if(lastBlock)
    {
        const middle = lastBlock.x + lastBlock.width / 2
        const x = Math.min(Math.max(middle - full / 2, 0), width() - full)
        const y = lastBlock.y
        lastBlock.visual.squashTween?.cancel()
        destroy(lastBlock.visual)
        destroy(lastBlock.hitbox)
        lastBlock = makeBlock(x, y, full)
        squash(lastBlock.visual, full)
        earlierBlock = { x, width: full}
    }
visualWidth = full
buildCat(cat, full)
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
                fall(sliceCat(x, y, width, 0, width))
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
                fall(sliceCat(x, y, width, right - x, x + width - right))
            }
            offset = left - x
            x = left
            width = overlap
        }
    }
    lastBlock = makeBlock(x - offset, y, width, visualWidth, offset)
    squash(lastBlock.visual, width)
    earlierBlock = { x, width: width }
    visualWidth = width
    buildCat(cat, width)
    level++
    cat.pos.y = height() - blockHeight * level - 3
    squash(cat, width, false, -0.25)
    if (level % 5 === 0) {
        speed *= 1.1
    }
    return true
}
let cat

scene("game", () => {
    health = maxHealth
    canCucumberFall = false
    runTime = 0
    isGameRunning = true
    lastBlock = null
    movementDirection = 1
    visualWidth = catWidth * spriteScale
    speed = 50
    level = 1
    earlierBlock = []
    let healthIndicators = []

    const heartCount = maxHealth / 2
    const heartSprites = ["heartEmpty", "heartHalf", "heartFull"]
    function drawHealth() {
        healthIndicators.forEach((icon) => destroy(icon))
        healthIndicators = []

        for (let i = 0; i < heartCount; i++) {
            const points = Math.max(0, Math.min(2, health - i * 2))
            healthIndicators.push(add([
                sprite(heartSprites[points]),
                pos(6 + i * 25, 22),
                fixed(),
                layer('ui')
            ]))

        }
    }

    function dealDamage(ammount = 1) {
        if (!isGameRunning) return
        health = Math.max(0, health - ammount)
        drawHealth()
        if (health === 0) endCard('Game Over', `The tower was demolished\nyou stacked cats all the\nway to ${((level - 1) * 0.25).toFixed(2)} meters`)
    }

    drawHealth()

    const gameBackground = add([
        sprite("background"),
        layer("background"),
        pos(0, -1400 + height()),
        fixed()
    ])

    setCamPos(center())
    onUpdate(() => {
        const focusY = isFleeing ? treat.pos.y : cat.pos.y
        const targetY = Math.min(height() / 2, focusY)
        setCamPos(width() / 2, lerp(getCamPos().y, targetY, 0.1))
    })
    cat = add([pos(24, height() - 24), scale(spriteScale), anchor('topleft')])
    buildCat(cat, visualWidth)

    // We will be using metric in this game!
    //the cat will be 0.25m
    const pixelsPerMeter = blockHeight * 4
    const fleeDist = 0.5
    const fleeDistances = [3, 5, 10]
    let fleeIndex = 0
    //where the treat resides
    let treatY = height() - fleeDistances[0] * pixelsPerMeter

    const treat = add([
        k.rect(24, 24, { radius: 4 }),
        color('#ff0000'),
        anchor('center'),
        pos(width() / 2, treatY),
rotate(0)
    ])

treat.onUpdate(() => {
    treat.angle += 120 * dt()
})
    // says how far from the treat you are, bc right now it's a guessing game, and it's not good
    const distText = add([
        text("", { size: 10 }),
        pos(6, 6),
        //makes it not move, theres already stuff that uses fixed, but I didnt do anything with it
        fixed(),
        layer('ui')
    ])

    function metersTo(y) {
        const towerTop = height() - blockHeight * (level - 1)
        return Math.max(0, (towerTop - y) / pixelsPerMeter)
    }

    let isFleeing = false

    function flee(meters) {
        canCucumberFall = true
        isFleeing = true
        treatY -= meters * pixelsPerMeter
        tween(treat.pos.y, treatY, 1, (y) => treat.pos.y = y, easings.easeOutBack).onEnd(() => wait(0.6, () => {
            isFleeing = false
            restoreFullSize()
            if (!eventCalled) {
                warningActive = true
                const cucumberEventAnnouncement = add([
                    sprite('cucumberBubble'),
                    fixed(),
                    scale(1.5),
                    anchor('center'),
                    pos(width() / 2, height() / 2),
                ])
                
                const cucumberText = cucumberEventAnnouncement.add([
                    text('DILL SHOWER!', {
                        size: 14,
                        width: 65,
                        textAlign: 'center'
                    }),
                    pos(0, 0),
                    anchor('center'),
                    color('#139138')
                ])

                eventCalled = true
                wait(2, () => {
                    destroy(cucumberEventAnnouncement)
                    destroy(cucumberText)
                    warningActive = false
                })
            }
        }))

    }

    function checkTreat() {
        if (fleeIndex < fleeDistances.length && metersTo(treatY) <= fleeDist) {
            flee(fleeDistances[fleeIndex])
            fleeIndex++
        }
        else if (metersTo(treatY) === 0) {
            cat.hidden = true
            endCard('You Win', "You finally got the treat")
        }
    }
    onUpdate(() => {
        distText.text = `Distance: ${metersTo(treat.pos.y).toFixed(2)}m`
    })
    let cucumberTimer = 0
    onUpdate(() => {
        if (!canCucumberFall) return
        cucumberTimer += dt()
        runTime += dt()

        if (cucumberTimer >= 1) {
            cucumberTimer -= 1
            chanceOfCucumber = rand(100)

        }

        if (chanceOfCucumber < 10 && runTime >= 10) {
            makeCucumberFall()
            console.log('test')
            runTime = 0
        }
    })
    let eventCalled = false

    function makeCucumberFall() {
        cucumberEvent = true

        const spawn = vec2(rand(width()), getCamPos().y - height() / 2 - 30)

        const target = vec2(width() / 2, height())

        const direction = target.sub(spawn).unit()

        const angle = Math.atan2(-direction.x, direction.y) * 180 / Math.PI

        const cucumber = add([
            sprite('cucumber'),
            pos(spawn),
            rotate(angle),
            area(),
            anchor('center')
        ])
        cucumber.use(k.move(direction, 100))

        cucumber.onCollide("tower", (tower) => {
            dealDamage(1)
            destroy(cucumber)
        })

        cucumber.onClick(() => destroy(cucumber))

        cucumber.onUpdate(() => {
            if (warningActive) return
            if (cucumber.pos.y > height() + 30) {
                destroy(cucumber)
            }
        })

    }

    function endCard(title, message) {
        isGameRunning = false
        const card = add([
            k.rect(150, 160, { radius: 5 }),
            outline(1, Color.fromHex('#ffffff')),
            anchor('center'),
            color('#783aa1'),
            pos(center()),
            fixed(),
            layer('ui'),
        ])
        card.add([text(title, { size: 16 }), anchor('center'), pos(0, -50)])
        card.add([text(message, { size: 8 }), anchor('center'), pos(0, -20)])

        function cardButton(label, y, action) {
            const b = card.add([
                k.rect(70, 20, { radius: 5 }),
                outline(1, Color.fromHex('#ffffff')),
                anchor('center'),
                color('#b16fdd'),
                anchor('center'),
                pos(0, y),
                area(),
                fixed(),
            ])
            b.add([text(label, { size: 10 }), anchor('center'), pos(0, 0), fixed()])
            b.onClick(action)
        }
        cardButton("Play Again", 15, () => go('game'))
        cardButton("Main Menu", 45, () => go('menu'))
    }

    onKeyPress("space", () => {
        if (!isGameRunning || isFleeing || warningActive) return
        if (placeBlock()) checkTreat()
        else endCard('Game Over', `The cat got too small =(\nyou stacked cats all the\nway to ${((level - 1) * 0.25).toFixed(2)} meters`)

        if (cat.pos.y + 12 < height() / 2) gameBackground.pos.y = gameBackground.pos.y + 12

    })

    onUpdate(() => {
        if (!isGameRunning || isFleeing) return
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
        k.rect(40, 20, { radius: 5 }),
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
        k.rect(60, 20, { radius: 5 }),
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

    playButton.onClick(() => {
        go('cutscene0')
    })

    settingsButton.onClick(() => {
        const settingsCard = add([
            k.rect(150, 200, { radius: 5 }),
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
    ["When granny goes to sleep...", 'cutscene1'],
    ["The little cats unite to get the treat...", 'cutscene2'],
    ["'Lets make a tower to get to the treat!'", 'cutscene2'],
]

function startWriting(dialog, txt) {
    txt.letterCount = 0;
    txt.text = dialog;

    const writing = loop(0.05, () => {
        txt.letterCount++
        if (txt.letterCount >= dialog.length) {
            writing.cancel();
        }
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
        add([sprite(dialog[1]), pos(center()), anchor('center'), color('#b16fdd')])

        const cutsceneText1 = add([
            text("", {
                size: 8,
                width: width() - 32,
                align: 'center',
                transform: (idx, ch) => {
                    return {
                        opacity: idx < cutsceneText1.letterCount ? 1 : 0
                    }
                }
            }),
            pos(10, 280),
            {
                letterCount: 0
            }
        ])

        startWriting(dialog[0], cutsceneText1)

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
