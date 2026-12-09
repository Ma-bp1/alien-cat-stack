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
    sprite("catHead"),
    pos(36, 90),
    area(),
    
]);

const catBody1 = cat.add([
    sprite("catBody"),
    pos(32, 0),
    area(),
    
])

const catBody2 = cat.add([
    sprite("catBum"),
    pos(64, 0),
    area(),
])

playButton.onClick(()=>{
    playButton.trigger('startGame')
})

playButton.on("startGame", ()=>{
    onKeyPress("space", () => {
        loop(1, () => {
            cat.move((0, 260), 100)
        })
    })

    loop(1, () => {
        cat.move(1200, 0)
    }) 
})

