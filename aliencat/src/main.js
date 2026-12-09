import kaplay from "kaplay";

const k = kaplay({
    debugKey: 'w',
    width: 180,
    height: 320,
    scale: 2,
});

k.loadRoot("./"); // A good idea for Itch.io publishing later
k.loadSprite("background", "background/background.png" )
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

const background = add([
    sprite("background"),
    pos(0, 0)
])

const playButton = add([
    k.rect(40, 20, {radius: 5}),
    outline(1, Color.fromHex('#bd8e38')),
    area(),
])

const playButtonText = playButton.add([
    text("Play", {
        size: 10,
    }),
    color('#43a1cc')
])

const cat = add([
    rect(128, 24),
    pos(24, height() - 24),
    area(),
    color('#b4b0b2')
]);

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

playButton.onClick(()=>{
    isGameRunning = true
})

playButton.on("startGame", ()=>{
    
})

onKeyPress("space", () => {
    if (!isGameRunning) return
    placingBlock = true
    placeBlock()
})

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



