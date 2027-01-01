// The Linux card: toast.ps1's design in QML, pinned to the bottom-right corner by layer-shell-qt.
// Run by server-blood/src/card_program.blood, which passes the spec as the last argument and reads the answer from the log.
import QtQuick
import QtQuick.Effects
import QtQuick.Shapes
import QtQuick.Window
import org.kde.layershell as LayerShell

Window {
    id: root

    readonly property var spec: JSON.parse(Qt.application.arguments[Qt.application.arguments.length - 1])
    readonly property bool isQuestion: spec.kind === "question"
    readonly property bool isSmall: spec.kind === "good" || spec.kind === "waiting"

    // The page's colours, from web-blood/page/page.css. Eight digits are alpha first.
    readonly property var palettes: ({
        light: {
            panel: "#FFFFFF", well: "#F0F5F5", fill: "#CFDADA",
            edge: "#170C2C30", rim: "#380C2C30", shadow: "#0C2C30", shadowOpacity: 0.28,
            ink: "#0C1B1D", soft: "#3A4A4C", dim: "#506164",
            you: "#8F4300", youMark: "#C86400", youFill: "#FFB224", onYou: "#2A1700", youGround: "#FFEFD1",
            bad: "#B3192B", badMark: "#DB2C3B", ok: "#0B6235", okMark: "#138A4B",
            run: "#0A52B8", runMark: "#1A70DF"
        },
        dark: {
            panel: "#1e1e1f", well: "#282829", fill: "#3B3B3C",
            edge: "#14FFFFFF", rim: "#33FFFFFF", shadow: "#000000", shadowOpacity: 0.6,
            ink: "#F3F3F4", soft: "#C4C4C5", dim: "#A7A7A8",
            you: "#FFBE4D", youMark: "#FFB224", youFill: "#FFB224", onYou: "#2A1700", youGround: "#342A1A",
            bad: "#FF9092", badMark: "#FF6468", ok: "#5CDB97", okMark: "#35C57B",
            run: "#83BDFF", runMark: "#4A9FFF"
        }
    })
    // A desktop that names neither gets the dark card.
    readonly property bool isDark: spec.theme === "dark" || (spec.theme !== "light" && Application.styleHints.colorScheme !== Qt.ColorScheme.Light)
    readonly property var colors: isDark ? palettes.dark : palettes.light

    // Solid shapes from Phosphor Icons 2 (MIT), on a 256 square, as in web-blood/src/shapes.blood.
    readonly property var shapes: ({
        ask: "M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24m0 168a12 12 0 1 1 12-12a12 12 0 0 1-12 12m8-48.72v.72a8 8 0 0 1-16 0v-8a8 8 0 0 1 8-8c13.23 0 24-9 24-20s-10.77-20-24-20s-24 9-24 20v4a8 8 0 0 1-16 0v-4c0-19.85 17.94-36 40-36s40 16.15 40 36c0 17.38-13.76 31.93-32 35.28",
        alert: "M236.8 188.09L149.35 36.22a24.76 24.76 0 0 0-42.7 0L19.2 188.09a23.51 23.51 0 0 0 0 23.72A24.35 24.35 0 0 0 40.55 224h174.9a24.35 24.35 0 0 0 21.33-12.19a23.51 23.51 0 0 0 .02-23.72M120 104a8 8 0 0 1 16 0v40a8 8 0 0 1-16 0Zm8 88a12 12 0 1 1 12-12a12 12 0 0 1-12 12",
        check: "M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24m45.66 85.66l-56 56a8 8 0 0 1-11.32 0l-24-24a8 8 0 0 1 11.32-11.32L112 148.69l50.34-50.35a8 8 0 0 1 11.32 11.32",
        spark: "M208 144a15.78 15.78 0 0 1-10.42 14.94L146 178l-19 51.62a15.92 15.92 0 0 1-29.88 0L78 178l-51.62-19a15.92 15.92 0 0 1 0-29.88L78 110l19-51.62a15.92 15.92 0 0 1 29.88 0L146 110l51.62 19A15.78 15.78 0 0 1 208 144m-56-96h16v16a8 8 0 0 0 16 0V48h16a8 8 0 0 0 0-16h-16V16a8 8 0 0 0-16 0v16h-16a8 8 0 0 0 0 16m88 32h-8v-8a8 8 0 0 0-16 0v8h-8a8 8 0 0 0 0 16h8v8a8 8 0 0 0 16 0v-8h8a8 8 0 0 0 0-16",
        close: "M208.49 191.51a12 12 0 0 1-17 17L128 145l-63.51 63.49a12 12 0 0 1-17-17L111 128L47.51 64.49a12 12 0 0 1 17-17L128 111l63.51-63.52a12 12 0 0 1 17 17L145 128Z"
    })
    readonly property var signal: ({
        stop: { shape: shapes.alert, mark: colors.badMark, text: colors.bad },
        good: { shape: shapes.check, mark: colors.okMark, text: colors.ok }
    })[spec.kind] || { shape: shapes.ask, mark: colors.youMark, text: colors.you }

    // Each corner is the one around it less the gap between them, so curves run parallel.
    readonly property int gap: 6
    readonly property int cardRadius: 20
    readonly property int tileRadius: cardRadius - gap
    // How far words stand in from the tiles' edge.
    readonly property int wordInset: 14

    // Room around the card for its shadow; right and below it also keeps the card off the screen's edge.
    readonly property int shadowRoom: 18
    readonly property int shadowReach: 32
    readonly property int cardWidth: 420

    // The page's typeface, which the server writes out beside this file. One file per weight, as WPF needs it.
    FontLoader { id: pageFont; source: "fonts/SchibstedGrotesk-400.ttf" }
    FontLoader { source: "fonts/SchibstedGrotesk-500.ttf" }
    FontLoader { source: "fonts/SchibstedGrotesk-600.ttf" }
    FontLoader { source: "fonts/SchibstedGrotesk-700.ttf" }

    // Without it, the first one installed: QML takes one family, not a list.
    readonly property string sans: {
        if (pageFont.status === FontLoader.Ready)
            return pageFont.name
        const installed = Qt.fontFamilies()
        return ["Schibsted Grotesk", "Inter", "Adwaita Sans", "Noto Sans"].find((family) => installed.includes(family)) || Application.font.family
    }

    // Qt says so from 6.12 on; before that the hint is missing and the card moves.
    readonly property bool isStill: !!Application.styleHints.accessibility?.motionPreference

    property bool finished: false

    // The page letters its options too, so "A" means the same in both places.
    function letter(index) {
        return String.fromCharCode(65 + index)
    }

    // Each answer line goes to the log behind a marker the wrapper looks for; QML cannot write to stdout.
    function finish(...lines) {
        if (finished)
            return
        finished = true
        for (const line of lines)
            console.log("ship-ui-answer: " + line)
        Qt.quit()
    }

    function answer(choice) {
        const typed = freeText.text.trim().replace(/\s+/g, " ")
        const lines = []
        if (choice)
            lines.push("choice: " + choice)
        if (typed)
            lines.push("text: " + typed)
        if (lines.length)
            finish(...lines)
    }

    width: shadowReach + cardWidth + shadowRoom
    height: shadowReach + card.height + shadowRoom
    color: "transparent"
    flags: Qt.FramelessWindowHint
    visible: true

    LayerShell.Window.scope: "ship-ui-toast"
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.anchors: LayerShell.Window.AnchorBottom | LayerShell.Window.AnchorRight
    LayerShell.Window.exclusionZone: -1
    // Keys reach the card only once clicked, so it never takes focus from what the user is typing.
    // Hyprland focuses an on-demand surface as soon as it shows, so the card starts with none, takes
    // the keyboard on a click, then shares it. The compositor learns of a change with the next frame.
    property int keys: LayerShell.Window.KeyboardInteractivityNone
    LayerShell.Window.keyboardInteractivity: keys
    onKeysChanged: root.update()
    onActiveChanged: if (active) keys = LayerShell.Window.KeyboardInteractivityOnDemand

    // Never closes under the pointer or a half-typed answer. It counts from the start again afterwards.
    Timer {
        interval: (root.spec.seconds || (root.isSmall ? 8 : 300)) * 1000
        running: !hover.hovered && !freeText.text
        onTriggered: root.finish("timeout")
    }

    MultiEffect {
        source: card
        anchors.fill: card
        opacity: card.opacity
        shadowEnabled: true
        shadowColor: root.colors.shadow
        shadowOpacity: root.colors.shadowOpacity
        shadowBlur: 1.0
        shadowVerticalOffset: 8
    }

    Rectangle {
        id: card

        x: root.shadowReach
        y: root.shadowReach
        width: root.cardWidth
        height: content.height
        radius: root.cardRadius
        color: root.colors.panel
        border.color: root.colors.edge

        opacity: root.isStill ? 1 : 0
        transform: Translate { id: rise; y: root.isStill ? 0 : 10 }
        ParallelAnimation {
            running: !root.isStill
            NumberAnimation { target: card; property: "opacity"; to: 1; duration: 180; easing.type: Easing.OutCubic }
            NumberAnimation { target: rise; property: "y"; to: 0; duration: 180; easing.type: Easing.OutCubic }
        }

        HoverHandler { id: hover }
        PressTakesKeys {}

        focus: true
        Keys.onPressed: (event) => {
            if (event.key === Qt.Key_Escape) {
                root.finish("later")
                event.accepted = true
                return
            }
            // A letter or its number picks an option, as on the Windows card.
            const byLetter = event.key - Qt.Key_A
            const pick = byLetter >= 0 && byLetter < 26 ? byLetter : event.key - Qt.Key_1
            // Qt counts the number pad itself as a modifier.
            if (!(event.modifiers & ~Qt.KeypadModifier) && pick >= 0 && pick < optionList.count) {
                root.answer(root.spec.options[pick].label)
                event.accepted = true
            }
        }

        Column {
            id: content

            x: root.gap
            width: parent.width - 2 * root.gap
            topPadding: 10
            bottomPadding: root.isQuestion ? 0 : root.gap

            // Head: icon, ticket, state, then what else waits, the time and the hide button.
            Item {
                width: parent.width
                height: 28

                Row {
                    // The shape has air of its own, so it starts further out to line up with the words.
                    x: root.wordInset - 2
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 6

                    Glyph {
                        anchors.verticalCenter: parent.verticalCenter
                        size: 20
                        shape: root.signal.shape
                        color: root.signal.mark
                    }
                    Words { anchors.verticalCenter: parent.verticalCenter; text: root.spec.tag || ""; font.pixelSize: 13; font.weight: Font.DemiBold }
                    Words { anchors.verticalCenter: parent.verticalCenter; text: root.spec.state || ""; font.pixelSize: 13; font.weight: Font.Medium; color: root.signal.text }
                }

                Row {
                    anchors.right: parent.right
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 6

                    Words {
                        anchors.verticalCenter: parent.verticalCenter
                        text: root.spec.more > 0 ? root.spec.more + " more waiting" : root.spec.time || ""
                        font.pixelSize: 13
                        color: root.colors.dim
                    }
                    Pressable {
                        width: 28
                        height: 28
                        radius: 14
                        color: "transparent"
                        ink: root.colors.dim
                        onClicked: root.finish("later")

                        Glyph {
                            anchors.centerIn: parent
                            size: 14
                            shape: root.shapes.close
                            color: root.colors.dim
                        }
                    }
                }
            }

            Words {
                x: root.wordInset
                width: parent.width - 2 * root.wordInset
                topPadding: root.isSmall ? 6 : 10
                text: root.spec.title || ""
                wrapMode: Text.Wrap
                maximumLineCount: 4
                font.pixelSize: root.isSmall ? 15 : 18
                font.weight: Font.DemiBold
                font.letterSpacing: root.isSmall ? -0.15 : -0.25
                lineHeight: root.isSmall ? 20 : 23
            }

            // An event's body, or why the question is asked. A recommendation carries its own reason.
            Words {
                visible: !!text
                x: root.wordInset
                width: parent.width - 2 * root.wordInset
                topPadding: root.isSmall ? 2 : 6
                text: root.spec.body || (root.spec.because && !(root.spec.recommended >= 0) ? "Why: " + root.spec.because : "")
                wrapMode: Text.Wrap
                maximumLineCount: 4
                font.pixelSize: 14
                lineHeight: 20
                color: root.colors.soft
            }

            // A question: one button per option, then a field for an answer of the user's own.
            Column {
                visible: root.isQuestion
                width: parent.width
                topPadding: 14
                spacing: 6

                Repeater {
                    id: optionList

                    model: root.isQuestion ? root.spec.options : []

                    OptionButton {
                        required property var modelData
                        required property int index

                        width: parent.width
                        key: root.letter(index)
                        label: modelData.label
                        detail: modelData.detail || ""
                        recommended: index === root.spec.recommended
                        onClicked: root.answer(modelData.label)
                    }
                }

                Rectangle {
                    width: parent.width
                    height: 44
                    radius: root.tileRadius
                    color: root.colors.well
                    border.width: freeText.activeFocus ? 2 : 1
                    border.color: freeText.activeFocus ? root.colors.runMark : root.colors.rim

                    TextInput {
                        id: freeText

                        // The field keeps its presses from the card.
                        PressTakesKeys {}

                        anchors.fill: parent
                        anchors.leftMargin: root.wordInset
                        anchors.rightMargin: sendButton.width + root.wordInset
                        verticalAlignment: TextInput.AlignVCenter
                        clip: true
                        font.family: root.sans
                        font.pixelSize: 14
                        color: root.colors.ink
                        selectionColor: root.colors.runMark
                        selectedTextColor: root.colors.panel
                        onAccepted: root.answer("")
                        // The first Escape leaves the field, so a slip does not throw the words away.
                        Keys.onEscapePressed: (event) => {
                            event.accepted = !!text
                            if (text)
                                card.forceActiveFocus()
                        }

                        Words {
                            visible: !freeText.text
                            anchors.verticalCenter: parent.verticalCenter
                            text: "Or type your own answer"
                            font: freeText.font
                            color: root.colors.dim
                        }
                    }

                    CardButton {
                        id: sendButton
                        anchors.right: parent.right
                        anchors.rightMargin: 4
                        y: 4
                        height: 36
                        radius: root.tileRadius - 4
                        label: "Send"
                        fill: enabled ? root.colors.ink : root.colors.fill
                        ink: enabled ? root.colors.panel : root.colors.dim
                        enabled: !!freeText.text.trim()
                        onClicked: root.answer("")
                    }
                }
            }

            // An event: open the page, or put it off.
            Item {
                visible: !root.isQuestion
                width: parent.width
                height: 14 + openButton.height

                CardButton {
                    id: openButton
                    y: 14
                    width: parent.width - (laterButton.visible ? laterButton.width + 6 : 0)
                    label: root.spec.action || "Open"
                    fill: root.isSmall ? root.colors.fill : root.spec.kind === "look" ? root.colors.youFill : root.colors.ink
                    ink: root.isSmall ? root.colors.ink : root.spec.kind === "look" ? root.colors.onYou : root.colors.panel
                    onClicked: root.finish("open")
                }
                CardButton {
                    id: laterButton
                    visible: !root.isSmall
                    anchors.right: parent.right
                    y: 14
                    label: "Later"
                    onClicked: root.finish("later")
                }
            }

            // A question's footer: the link to the page, and the keys once the card has them.
            Item {
                visible: root.isQuestion
                width: parent.width
                height: 44

                Words {
                    x: root.wordInset
                    anchors.verticalCenter: parent.verticalCenter
                    text: "Open in command center"
                    font.pixelSize: 13
                    font.weight: Font.DemiBold
                    font.underline: openLink.containsMouse
                    color: root.colors.run

                    MouseArea {
                        id: openLink
                        anchors.fill: parent
                        anchors.margins: -8
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: root.finish("open")
                    }
                }

                Words {
                    visible: root.active && !freeText.activeFocus
                    anchors.right: parent.right
                    anchors.rightMargin: root.wordInset
                    anchors.verticalCenter: parent.verticalCenter
                    text: optionList.count > 1 ? (optionList.count > 2 ? "A to " : "A or ") + root.letter(optionList.count - 1) + " picks, Esc hides" : "Esc hides"
                    font.pixelSize: 12
                    color: root.colors.dim
                }
            }
        }
    }

    component PressTakesKeys: PointHandler {
        onActiveChanged: if (active && !root.active) root.keys = LayerShell.Window.KeyboardInteractivityExclusive
    }

    component Words: Text {
        elide: Text.ElideRight
        font.family: root.sans
        lineHeightMode: lineHeight > 2 ? Text.FixedHeight : Text.ProportionalHeight
        color: root.colors.ink
    }

    component Glyph: Item {
        id: glyph

        property int size
        property string shape
        property color color

        width: size
        height: size

        Shape {
            width: 256
            height: 256
            scale: glyph.size / 256
            transformOrigin: Item.TopLeft
            preferredRendererType: Shape.CurveRenderer

            ShapePath {
                strokeWidth: -1
                fillColor: glyph.color
                PathSvg { path: glyph.shape }
            }
        }
    }

    // Any ground that takes a press. Under the pointer it is tinted with its own ink.
    component Pressable: Rectangle {
        id: pressable

        property color ink: root.colors.ink
        property real tint: 0.07
        signal clicked

        Rectangle {
            anchors.fill: parent
            radius: parent.radius
            color: pressable.ink
            opacity: pressArea.containsMouse && pressable.enabled ? pressable.tint : 0
        }

        MouseArea {
            id: pressArea
            anchors.fill: parent
            hoverEnabled: true
            cursorShape: pressable.enabled ? Qt.PointingHandCursor : Qt.ArrowCursor
            onClicked: pressable.clicked()
        }
    }

    component CardButton: Pressable {
        id: button

        property string label
        property color fill: root.colors.fill

        width: buttonText.implicitWidth + 32
        height: root.isSmall ? 36 : 42
        radius: root.tileRadius
        color: fill

        Words {
            id: buttonText
            anchors.centerIn: parent
            text: button.label
            font.pixelSize: 14
            font.weight: Font.DemiBold
            color: button.ink
        }
    }

    component OptionButton: Pressable {
        id: option

        property string key
        property string label
        property string detail
        property bool recommended

        height: Math.max(44, optionText.height + 24)
        radius: root.tileRadius
        color: recommended ? root.colors.youGround : root.colors.well
        // Lighter than on a button, so the letter's square still shows.
        tint: 0.035

        Rectangle {
            id: keyBox
            x: 10
            y: 10
            width: 24
            height: 24
            radius: 7
            color: option.recommended ? root.colors.youFill : root.colors.fill

            Words {
                anchors.centerIn: parent
                text: option.key
                font.pixelSize: 13
                font.weight: Font.Bold
                color: option.recommended ? root.colors.onYou : root.colors.ink
            }
        }

        Column {
            id: optionText
            anchors.left: keyBox.right
            anchors.leftMargin: 10
            anchors.right: parent.right
            anchors.rightMargin: root.wordInset
            y: 12
            spacing: 2

            Words {
                width: parent.width
                text: option.label
                wrapMode: Text.Wrap
                maximumLineCount: 3
                font.pixelSize: 15
                font.weight: Font.DemiBold
                font.letterSpacing: -0.15
                lineHeight: 20
            }
            // On its own line, so a long answer keeps the whole width.
            Row {
                visible: option.recommended
                width: parent.width
                spacing: 6

                Glyph {
                    id: spark
                    y: 1
                    size: 16
                    shape: root.shapes.spark
                    color: root.colors.youMark
                    Accessible.role: Accessible.Graphic
                    Accessible.name: "Recommended"
                }
                Words {
                    width: parent.width - spark.width - parent.spacing
                    // It is written to follow "because".
                    text: (root.spec.because || "").replace(/^./, first => first.toUpperCase())
                    wrapMode: Text.Wrap
                    maximumLineCount: 3
                    font.pixelSize: 13
                    font.weight: Font.Medium
                    lineHeight: 18
                    color: root.colors.you
                }
            }
            Words {
                visible: !!option.detail
                width: parent.width
                text: option.detail
                wrapMode: Text.Wrap
                maximumLineCount: 3
                font.pixelSize: 13
                lineHeight: 18
                color: root.colors.soft
            }
        }
    }
}
