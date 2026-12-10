import kaplay from "kaplay";

const k = kaplay({
    debugKey: 'w',
    width: 180,
    height: 320,
    scale: 2,
});

setLayers(["background", "game", "ui"], "game")

k.loadRoot("./"); // A good idea for Itch.io publishing later
k.loadSprite("gameBackground", "images/background.png" )
k.loadSprite("catHead", "sprites/catHead.png");
k.loadSprite("catBody", "sprites/catBody.png");
k.loadSprite("catBum", "sprites/catBum.png");

var isGameRunning = false
var catPosition = (24, 90)
var catSize = (128, 24)
var isOnBorder = false
var speed = 50
var level = 1
var earlierBlock = []
var placingBlock = false
var gameOver = false
var isTalking = false
var currentDialogue = 0
var timer = 0
var timerEnabled = false
var cutsceneLoaded = false

scene("game", () => {
    function placeBlock() {
    
        if (level == 1){
            earlierBlock = [cat.pos.x, 128, 24]
            const block = add([
            k.rect(128, 24),
            pos(cat.pos.x, height() - 24 * level),
            area(),
            color('#b4b0b2')
            ]);
            
            level++
            cat.pos.y = (height() - 24 * level) - 3
            return
        }

        var errorMargin = 1
        var blockSize = 128
        var calcx = Math.max(cat.pos.x, earlierBlock[0])
        var calcEnd = Math.min((cat.pos.x + cat.width), earlierBlock[0] + earlierBlock[1])

        blockSize = calcEnd - calcx
        var bonus = errorMargin <= Math.abs(earlierBlock[1] - blockSize)

        if (bonus) {
            
        }

        earlierBlock = [
            calcx, blockSize, 24 * level
        ]

        if (blockSize < 24) {
            gameOver = true
            isGameRunning = false
        }

        const block = add([
            k.rect(blockSize, 24),
            pos(calcx, height() - 24 * level),
            area(),
            color('#b4b0b2')
        ]);
        
        level++

        cat.width = blockSize

        cat.pos.y = (height() - 24 * level) - 3


        if (level % 5 == 0) {
            speed = speed * 1.1
        }

        bonus = false 
    }

    function showDialogue() {

        const characters = {
            "cat 1": {
                "sprite": "",
                "name": "cat 1",
                "sound": "",
            },
            "cat 2": {
                "sprite": "",
                "name": "cat 2",
                "sound": "",
            }
        }

        const dialogue = [
            ["cat 1", "we're almost there!"],
            ["cat 2", "this will be easy peasy..."],
            ["cat 1", "wait, what?"]
        ]

        if (isTalking) {
            const dialogueBox = add([
                k.rect(width() - 30, 60, {radius: 4}),
                layer("ui"),
                anchor('center'),
                pos(center().x, height() - 80),
                outline(2, Color.fromHex('#b47d3e'))
            ])

            const dialogueText = add([
                text("", {
                    size: 14,
                }),
                layer("ui"),
                color('#000000'),
                pos(dialogueBox.pos),
                anchor('center'),
                {
                    letterCount: 0
                },
            ])
        }

        onButtonPress("next", () => {
            if (isTalking) return

            currentDialogue = (currentDialogue + 1) % dialogue.length
            updateDialogue()
        })

        function updateDialogue(){
            const [character, dialogue, effect] = dialogue[currentDialogue]
            //replace sprites
            avatar.use(sprite(characters[character].sprite))

            //update dialogue text
            startWriting(dialogue, character)   
        }

        function startWriting(dialogue, character){
            isTalking = true
            dialogueText.letterCount = 0
            dialogueText.text = dialogue
            const length = dialogueText.formattedText().renderedText.length

            const writing = loop(0.05, () => {
                dialogueText.letterCount = Math.min(
                    dialogueText.letterCount + 1,
                    length,
                )
                play(characters[character].sound, {

                })
                if (dialogueText.letterCount == length){
                    isTalking = false
                    writing.cancel()
                }
            })
        }
    }

    const gameBackground = add([
        sprite("gameBackground"),
        layer("background"),
        pos(0, 0)
    ])

    onKeyPress("space", () => {
        if (!isGameRunning) return
        placingBlock = true
        placeBlock()
    })

    const cat = add([
        k.rect(128, 24),
        pos(24, height() - 24),
        area(),
        color('#b4b0b2')
    ]);

    onUpdate(() => {
        if (isGameRunning) 
        {   
            if(!placingBlock)
            {
                if (cat.pos.x + cat.width >= width()) {isOnBorder = true}
                if (!isOnBorder) 
                {
                    cat.move(speed, 0)
                    
                }
                else if (isOnBorder){
                    if (cat.pos.x <= 0) {isOnBorder = false}
                    else {
                        cat.move(-speed, 0)
                    }
                }
            }  
            placingBlock = false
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
        go("cutscene1", {})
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

var cutsceneText = [
    "When granny goes to sleep...",
    "The little cats unite to get the treat...",
    "'Lets make a tower to get the treat!'"
]

function typewriter () {
    cutsceneText.letterCount = 0
    const length = cutsceneText.formattedText().renderedText.length

    const writing = loop(0.05, ()=> {
        cutsceneText.letterCount = Math.min(
            cutsceneText.letterCount + 1,
            length
        )
        if (cutsceneText.letterCount == length) {
            writing.cancel()
        }
    })
}

scene("cutscene1", () => {
    cutsceneLoaded = true

    const background = add([
        rect(180, 320),
        color('#411e70')
    ])

    const cutscene = add([
        k.rect(180, 180),
        pos(center()),
        anchor('center'),
        color('#b16fdd')
    ])

    const text = add([
        text(cutsceneText[0], {
            size: 8
        }),
        pos(10, 280), 
        {
            letterCount: 0
        }
    ])

    onload(() => {
        typewriter()
    })

    onKeyPress((key) => {
        go('cutscene2', {})
    })

    onClick(() => go('cutscene2'))
    
})

scene("cutscene2", () => {

    const background = add([
        rect(180, 320),
        color('#411e70')
    ])

    const cutscene = add([
        k.rect(180, 180),
        pos(center()),
        anchor('center'),
        color('#b16fdd')
    ])

    const text = add([
        text(cutsceneText[1], {
            size: 8
        }),
        pos(10, 280)
    ])

    onKeyPress((key) => {
        go('cutscene3', {})
    })

    onClick(() => go('cutscene3'))
    
})

scene("cutscene3", () => {

    const background = add([
        rect(180, 320),
        color('#411e70')
    ])

    const cutscene = add([
        k.rect(180, 180),
        pos(center()),
        anchor('center'),
        color('#b16fdd')
    ])

    const text = add([
        text(cutsceneText[2], {
            size: 8
        }),
        anchor('center'),
        pos(width() - 100, height() - 40)
    ])

    onKeyPress((key) => {
        isGameRunning = true
        go("game", {})
    })

    onClick(() => {
        isGameRunning = true
        go('game')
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



