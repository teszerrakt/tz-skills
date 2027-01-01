# Shows one toast at the bottom-right from a JSON spec and prints what happened:
#   question: "choice: <label>", "text: <words>", "open", "later" or "timeout"
#   look, stop, good, waiting: "open", "later" or "timeout"
# Changes no system setting.
param(
  [Parameter(Mandatory = $true)][string]$Spec,
  # Writes the toast to a PNG and exits without showing it. For checking the look.
  [string]$RenderTo = ""
)

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
$s = Get-Content -Raw -Encoding UTF8 -LiteralPath $Spec | ConvertFrom-Json

# The page's colours, from web-blood/page/page.css. Eight digits are alpha first.
$palettes = @{
  light = @{
    panel = '#FFFFFF'; well = '#F0F5F5'; fill = '#CFDADA'
    edge = '#170C2C30'; rim = '#380C2C30'; shadow = '#0C2C30'; shadowOpacity = '0.28'
    ink = '#0C1B1D'; soft = '#3A4A4C'; dim = '#506164'
    you = '#8F4300'; youMark = '#C86400'; youFill = '#FFB224'; onYou = '#2A1700'; youGround = '#FFEFD1'
    bad = '#B3192B'; badMark = '#DB2C3B'; ok = '#0B6235'; okMark = '#138A4B'
    run = '#0A52B8'; runMark = '#1A70DF'
  }
  dark = @{
    panel = '#1e1e1f'; well = '#282829'; fill = '#3B3B3C'
    edge = '#14FFFFFF'; rim = '#33FFFFFF'; shadow = '#000000'; shadowOpacity = '0.6'
    ink = '#F3F3F4'; soft = '#C4C4C5'; dim = '#A7A7A8'
    you = '#FFBE4D'; youMark = '#FFB224'; youFill = '#FFB224'; onYou = '#2A1700'; youGround = '#342A1A'
    bad = '#FF9092'; badMark = '#FF6468'; ok = '#5CDB97'; okMark = '#35C57B'
    run = '#83BDFF'; runMark = '#4A9FFF'
  }
}
$theme = [string]$s.theme
if ($theme -ne 'light' -and $theme -ne 'dark') {
  # Windows writes this value the first time the user picks a mode; without it apps are light.
  $personal = Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' -Name AppsUseLightTheme -ErrorAction SilentlyContinue
  $theme = if ($personal -and $personal.AppsUseLightTheme -eq 0) { 'dark' } else { 'light' }
}
$colors = $palettes[$theme]

# Solid shapes from Phosphor Icons 2 (MIT), on a 256 square, as in web-blood/src/shapes.blood.
$shapes = @{
  ask   = 'M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24m0 168a12 12 0 1 1 12-12a12 12 0 0 1-12 12m8-48.72v.72a8 8 0 0 1-16 0v-8a8 8 0 0 1 8-8c13.23 0 24-9 24-20s-10.77-20-24-20s-24 9-24 20v4a8 8 0 0 1-16 0v-4c0-19.85 17.94-36 40-36s40 16.15 40 36c0 17.38-13.76 31.93-32 35.28'
  alert = 'M236.8 188.09L149.35 36.22a24.76 24.76 0 0 0-42.7 0L19.2 188.09a23.51 23.51 0 0 0 0 23.72A24.35 24.35 0 0 0 40.55 224h174.9a24.35 24.35 0 0 0 21.33-12.19a23.51 23.51 0 0 0 .02-23.72M120 104a8 8 0 0 1 16 0v40a8 8 0 0 1-16 0Zm8 88a12 12 0 1 1 12-12a12 12 0 0 1-12 12'
  check = 'M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24m45.66 85.66l-56 56a8 8 0 0 1-11.32 0l-24-24a8 8 0 0 1 11.32-11.32L112 148.69l50.34-50.35a8 8 0 0 1 11.32 11.32'
  spark = 'M208 144a15.78 15.78 0 0 1-10.42 14.94L146 178l-19 51.62a15.92 15.92 0 0 1-29.88 0L78 178l-51.62-19a15.92 15.92 0 0 1 0-29.88L78 110l19-51.62a15.92 15.92 0 0 1 29.88 0L146 110l51.62 19A15.78 15.78 0 0 1 208 144m-56-96h16v16a8 8 0 0 0 16 0V48h16a8 8 0 0 0 0-16h-16V16a8 8 0 0 0-16 0v16h-16a8 8 0 0 0 0 16m88 32h-8v-8a8 8 0 0 0-16 0v8h-8a8 8 0 0 0 0 16h8v8a8 8 0 0 0 16 0v-8h8a8 8 0 0 0 0-16'
  close = 'M208.49 191.51a12 12 0 0 1-17 17L128 145l-63.51 63.49a12 12 0 0 1-17-17L111 128L47.51 64.49a12 12 0 0 1 17-17L128 111l63.51-63.52a12 12 0 0 1 17 17L145 128Z'
}
$small = $s.kind -eq 'good' -or $s.kind -eq 'waiting'
$signal = @{
  stop = @{ shape = 'alert'; mark = 'badMark'; text = 'bad' }
  good = @{ shape = 'check'; mark = 'okMark'; text = 'ok' }
}[[string]$s.kind]
if (-not $signal) { $signal = @{ shape = 'ask'; mark = 'youMark'; text = 'you' } }

# {name} in the markup below is a colour from the table.
function Paint([string]$markup) {
  foreach ($name in $colors.Keys) { $markup = $markup.Replace("{$name}", $colors[$name]) }
  $markup
}

[xml]$xaml = Paint @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ShowActivated="False"
        Focusable="True" SizeToContent="Height" Width="474" ResizeMode="NoResize"
        FontFamily="Schibsted Grotesk, Segoe UI" TextOptions.TextFormattingMode="Display">
  <Window.Resources>
    <!-- A button's Tag is its corner radius. Under the pointer it is tinted with its own ink. -->
    <Style x:Key="Flat" TargetType="Button">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Background" Value="{fill}"/>
      <Setter Property="Foreground" Value="{ink}"/>
      <Setter Property="FontSize" Value="14"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Tag" Value="14"/>
      <Setter Property="FocusVisualStyle" Value="{x:Null}"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Grid>
              <Border Background="{TemplateBinding Background}" x:Name="Ground"
                      CornerRadius="{Binding Tag, RelativeSource={RelativeSource TemplatedParent}}"/>
              <Border x:Name="Tint" Background="{TemplateBinding Foreground}" Opacity="0"
                      CornerRadius="{Binding Tag, RelativeSource={RelativeSource TemplatedParent}}"/>
              <Border x:Name="Ring" BorderBrush="{runMark}" BorderThickness="2" Visibility="Collapsed"
                      CornerRadius="{Binding Tag, RelativeSource={RelativeSource TemplatedParent}}"/>
              <ContentPresenter x:Name="Words" Margin="{TemplateBinding Padding}" VerticalAlignment="Center" HorizontalAlignment="Center"/>
            </Grid>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True">
                <Setter TargetName="Tint" Property="Opacity" Value="0.07"/>
              </Trigger>
              <Trigger Property="IsKeyboardFocused" Value="True">
                <Setter TargetName="Ring" Property="Visibility" Value="Visible"/>
              </Trigger>
              <Trigger Property="IsEnabled" Value="False">
                <Setter TargetName="Tint" Property="Opacity" Value="0"/>
                <Setter TargetName="Ground" Property="Background" Value="{fill}"/>
                <Setter TargetName="Words" Property="TextElement.Foreground" Value="{dim}"/>
              </Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>
  <!-- Room for the shadow. Right and below it also keeps the card off the screen's edge. -->
  <Grid Margin="36,30,18,18">
    <!-- The shadow has its own ground: an effect on the card itself would blur its words. -->
    <Border CornerRadius="20" Background="{panel}">
      <Border.Effect>
        <DropShadowEffect BlurRadius="32" ShadowDepth="8" Direction="270" Opacity="{shadowOpacity}" Color="{shadow}"/>
      </Border.Effect>
    </Border>
    <Border CornerRadius="20" Background="{panel}" BorderBrush="{edge}" BorderThickness="1">
      <StackPanel Margin="5,9,5,0">
        <DockPanel x:Name="Head" LastChildFill="False" Height="28" Margin="12,0,2,0">
          <Viewbox Width="20" Height="20" VerticalAlignment="Center" Margin="0,0,6,0">
            <Canvas Width="256" Height="256">
              <Path x:Name="Dot"/>
            </Canvas>
          </Viewbox>
          <TextBlock x:Name="TagText" FontSize="13" FontWeight="SemiBold" Foreground="{ink}" VerticalAlignment="Center"/>
          <TextBlock x:Name="StateText" FontSize="13" FontWeight="Medium" VerticalAlignment="Center" Margin="6,0,0,0"/>
          <Button x:Name="Hide" DockPanel.Dock="Right" Style="{StaticResource Flat}" Tag="14" Width="28" Height="28" Margin="6,0,0,0"
                  Background="Transparent" Foreground="{dim}" ToolTip="Hide for now">
            <Viewbox Width="14" Height="14">
              <Canvas Width="256" Height="256">
                <Path x:Name="Cross" Fill="{dim}"/>
              </Canvas>
            </Viewbox>
          </Button>
          <TextBlock x:Name="Clock" DockPanel.Dock="Right" FontSize="13" Foreground="{dim}" VerticalAlignment="Center"/>
        </DockPanel>
        <TextBlock x:Name="Title" FontSize="18" FontWeight="SemiBold" Foreground="{ink}" TextWrapping="Wrap" TextTrimming="CharacterEllipsis"
                   MaxHeight="92" Margin="14,10,14,0" LineHeight="23" LineStackingStrategy="BlockLineHeight"/>
        <TextBlock x:Name="Body" FontSize="14" Foreground="{soft}" TextWrapping="Wrap" TextTrimming="CharacterEllipsis"
                   MaxHeight="80" Margin="14,6,14,0" LineHeight="20" LineStackingStrategy="BlockLineHeight"/>
        <StackPanel x:Name="OptionList" Margin="0,8,0,0"/>
        <Grid x:Name="FreeRow" Margin="0,6,0,0" Height="44">
          <Border CornerRadius="14" Background="{well}" BorderBrush="{rim}" BorderThickness="1"/>
          <Border x:Name="FreeRing" CornerRadius="14" BorderBrush="{runMark}" BorderThickness="2" Visibility="Collapsed"/>
          <Grid>
            <Grid.ColumnDefinitions>
              <ColumnDefinition Width="*"/>
              <ColumnDefinition Width="Auto"/>
            </Grid.ColumnDefinitions>
            <TextBlock x:Name="FreeHint" Text="Or type your own answer" FontSize="14" Foreground="{dim}"
                       VerticalAlignment="Center" Margin="14,0,12,0" IsHitTestVisible="False"/>
            <TextBox x:Name="Free" Background="Transparent" BorderThickness="0" Foreground="{ink}" CaretBrush="{ink}" SelectionBrush="{runMark}"
                     FontSize="14" VerticalContentAlignment="Center" Margin="2,2,0,2" Padding="10,0,10,0"/>
            <Button x:Name="Send" Grid.Column="1" Style="{StaticResource Flat}" Tag="10" Content="Send" Margin="0,4,4,4" Padding="16,0,16,0"
                    Background="{ink}" Foreground="{panel}" IsEnabled="False"/>
          </Grid>
        </Grid>
        <Grid x:Name="Actions" Margin="0,14,0,5">
          <Grid.ColumnDefinitions>
            <ColumnDefinition Width="*"/>
            <ColumnDefinition Width="Auto"/>
          </Grid.ColumnDefinitions>
          <Button x:Name="Primary" Style="{StaticResource Flat}" Height="42" Padding="16,0,16,0" Background="{youFill}" Foreground="{onYou}"/>
          <Button x:Name="Later" Grid.Column="1" Style="{StaticResource Flat}" Content="Later" Height="42" Padding="16,0,16,0" Margin="6,0,0,0"/>
        </Grid>
        <DockPanel x:Name="Foot" LastChildFill="False" Height="43" Margin="14,0,14,0">
          <TextBlock x:Name="OpenLink" Text="Open in command center" FontSize="13" FontWeight="SemiBold" Foreground="{run}" Cursor="Hand" VerticalAlignment="Center"/>
          <TextBlock x:Name="Keys" DockPanel.Dock="Right" FontSize="12" Foreground="{dim}" VerticalAlignment="Center" Visibility="Hidden"/>
        </DockPanel>
      </StackPanel>
    </Border>
  </Grid>
</Window>
'@

$optionXaml = Paint @'
<Button xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Background="{well}" Foreground="{ink}" Margin="0,6,0,0" Cursor="Hand" MinHeight="44" FocusVisualStyle="{x:Null}">
  <Button.Template>
    <ControlTemplate TargetType="Button">
      <Grid>
        <Border CornerRadius="14" Background="{TemplateBinding Background}"/>
        <Border x:Name="Tint" CornerRadius="14" Background="{TemplateBinding Foreground}" Opacity="0"/>
        <Border x:Name="Ring" CornerRadius="14" BorderBrush="{runMark}" BorderThickness="2" Visibility="Collapsed"/>
        <ContentPresenter Margin="10,10,14,10" HorizontalAlignment="Stretch" VerticalAlignment="Center"/>
      </Grid>
      <ControlTemplate.Triggers>
        <Trigger Property="IsMouseOver" Value="True">
          <Setter TargetName="Tint" Property="Opacity" Value="0.035"/>
        </Trigger>
        <Trigger Property="IsKeyboardFocused" Value="True">
          <Setter TargetName="Ring" Property="Visibility" Value="Visible"/>
        </Trigger>
      </ControlTemplate.Triggers>
    </ControlTemplate>
  </Button.Template>
  <Grid>
    <Grid.ColumnDefinitions>
      <ColumnDefinition Width="Auto"/>
      <ColumnDefinition Width="*"/>
    </Grid.ColumnDefinitions>
    <Border x:Name="KeyBox" Grid.Column="0" Width="24" Height="24" CornerRadius="7" Background="{fill}" Margin="0,0,10,0" VerticalAlignment="Top">
      <TextBlock x:Name="Key" FontSize="13" FontWeight="Bold" Foreground="{ink}" HorizontalAlignment="Center" VerticalAlignment="Center"/>
    </Border>
    <StackPanel Grid.Column="1" Margin="0,2,0,2" VerticalAlignment="Center">
      <TextBlock x:Name="Label" FontSize="15" FontWeight="SemiBold" Foreground="{ink}" TextWrapping="Wrap" TextTrimming="CharacterEllipsis"
                 MaxHeight="60" LineHeight="20" LineStackingStrategy="BlockLineHeight"/>
      <DockPanel x:Name="PickRow" Margin="0,2,0,0" Visibility="Collapsed">
        <Path x:Name="Spark" Width="16" Height="16" Stretch="Uniform" Fill="{youMark}" Margin="0,1,6,0" VerticalAlignment="Top"
              AutomationProperties.Name="Recommended"/>
        <TextBlock x:Name="Pick" FontSize="13" FontWeight="Medium" Foreground="{you}" TextWrapping="Wrap" TextTrimming="CharacterEllipsis"
                   MaxHeight="54" LineHeight="18" LineStackingStrategy="BlockLineHeight"/>
      </DockPanel>
      <TextBlock x:Name="Detail" FontSize="13" Foreground="{soft}" TextWrapping="Wrap" TextTrimming="CharacterEllipsis"
                 MaxHeight="54" LineHeight="18" LineStackingStrategy="BlockLineHeight" Margin="0,2,0,0"/>
    </StackPanel>
  </Grid>
</Button>
'@

$win = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xaml))
# The page's typeface, which the server writes out beside this file. Windows does not have it.
$fonts = Join-Path $PSScriptRoot 'fonts'
if (Test-Path -LiteralPath (Join-Path $fonts 'SchibstedGrotesk-400.ttf')) {
  $win.FontFamily = New-Object System.Windows.Media.FontFamily((New-Object Uri "$fonts\"), './#Schibsted Grotesk, Segoe UI')
}
$brush = New-Object System.Windows.Media.BrushConverter
function Tone($name) { $brush.ConvertFromString($colors[$name]) }
function Part($name) { $win.FindName($name) }
function Gone($name) { (Part $name).Visibility = 'Collapsed' }

$script:result = 'timeout'
function Finish($value) { $script:result = $value; $win.Close() }

(Part 'Dot').Fill = Tone $signal.mark
(Part 'Dot').Data = [System.Windows.Media.Geometry]::Parse($shapes[$signal.shape])
(Part 'Cross').Data = [System.Windows.Media.Geometry]::Parse($shapes.close)
(Part 'TagText').Text = [string]$s.tag
(Part 'StateText').Text = [string]$s.state
(Part 'StateText').Foreground = Tone $signal.text
(Part 'Clock').Text = if ($s.more -gt 0) { "$($s.more) more waiting" } else { [string]$s.time }
(Part 'Title').Text = [string]$s.title
# A recommendation carries its own reason, on the option.
$hasPick = $s.kind -eq 'question' -and $s.recommended -ge 0
if ($s.body) { (Part 'Body').Text = [string]$s.body }
elseif ($s.because -and -not $hasPick) { (Part 'Body').Text = "Why: $($s.because)" }
else { Gone 'Body' }

# The page letters its options too, so "A" means the same in both places.
function Letter($index) { [string][char](65 + $index) }

$picks = @()
if ($s.kind -eq 'question') {
  Gone 'Actions'
  $list = Part 'OptionList'
  $i = 0
  foreach ($o in @($s.options)) {
    $btn = [Windows.Markup.XamlReader]::Parse($optionXaml)
    $grid = $btn.Content
    $grid.FindName('Key').Text = Letter $i
    $grid.FindName('Label').Text = [string]$o.label
    $detail = $grid.FindName('Detail')
    if ($o.detail) { $detail.Text = [string]$o.detail } else { $detail.Visibility = 'Collapsed' }
    if ($i -eq $s.recommended) {
      $grid.FindName('Spark').Data = [System.Windows.Media.Geometry]::Parse($shapes.spark)
      # It is written to follow "because".
      $grid.FindName('Pick').Text = if ($s.because) { $s.because.Substring(0, 1).ToUpper() + $s.because.Substring(1) } else { '' }
      $grid.FindName('PickRow').Visibility = 'Visible'
      $btn.Background = Tone 'youGround'
      $grid.FindName('KeyBox').Background = Tone 'youFill'
      $grid.FindName('Key').Foreground = Tone 'onYou'
    }
    $btn.Tag = [string]$o.label
    $btn.Add_Click({ param($b, $e) Answer $b.Tag })
    [void]$list.Children.Add($btn)
    $picks += [string]$o.label
    $i++
  }
  (Part 'Keys').Text = if ($picks.Count -gt 1) { "A $(if ($picks.Count -gt 2) { 'to' } else { 'or' }) $(Letter ($picks.Count - 1)) picks, Esc hides" } else { 'Esc hides' }
} else {
  Gone 'OptionList'; Gone 'FreeRow'; Gone 'Foot'
  $open = Part 'Primary'
  if ($small) {
    Gone 'Later'
    $title = Part 'Title'
    $title.FontSize = 15; $title.LineHeight = 20; $title.MaxHeight = 80; $title.Margin = '14,6,14,0'
    (Part 'Body').Margin = '14,2,14,0'
    $open.Height = 36; $open.Background = Tone 'fill'; $open.Foreground = Tone 'ink'
  } elseif ($s.kind -ne 'look') {
    $open.Background = Tone 'ink'; $open.Foreground = Tone 'panel'
  }
  $open.Content = if ($s.action) { [string]$s.action } else { 'Open' }
}

$free = Part 'Free'
function Answer($choice) {
  $note = $free.Text.Trim()
  $out = @()
  if ($choice) { $out += "choice: $choice" }
  if ($note) { $out += "text: $($note -replace '\s+', ' ')" }
  if ($out.Count) { Finish ($out -join "`n") }
}

$free.Add_TextChanged({
  (Part 'FreeHint').Visibility = if ($free.Text) { 'Collapsed' } else { 'Visible' }
  (Part 'Send').IsEnabled = [bool]$free.Text.Trim()
  Pace
})
$free.Add_GotKeyboardFocus({ (Part 'FreeRing').Visibility = 'Visible' })
$free.Add_LostKeyboardFocus({ (Part 'FreeRing').Visibility = 'Collapsed' })
(Part 'Send').Add_Click({ Answer '' })
(Part 'Hide').Add_Click({ Finish 'later' })
(Part 'Later').Add_Click({ Finish 'later' })
(Part 'Primary').Add_Click({ Finish 'open' })
(Part 'OpenLink').Add_MouseLeftButtonUp({ Finish 'open' })

$win.Add_PreviewKeyDown({
  param($w, $e)
  if ($e.Key -eq 'Escape') {
    # The first Escape leaves the field, so a slip does not throw the words away.
    if ($free.IsKeyboardFocused -and $free.Text) { [void]$win.Focus(); $e.Handled = $true } else { Finish 'later' }
    return
  }
  if ($free.IsKeyboardFocused) {
    if ($e.Key -eq 'Return') { Answer ''; $e.Handled = $true }
    return
  }
  if ([System.Windows.Input.Keyboard]::Modifiers -ne 'None') { return }
  $n = -1
  if ($e.Key -ge 'A' -and $e.Key -le 'I') { $n = [int]$e.Key - [int][System.Windows.Input.Key]::A }
  if ($e.Key -ge 'D1' -and $e.Key -le 'D9') { $n = [int]$e.Key - [int][System.Windows.Input.Key]::D1 }
  if ($e.Key -ge 'NumPad1' -and $e.Key -le 'NumPad9') { $n = [int]$e.Key - [int][System.Windows.Input.Key]::NumPad1 }
  if ($n -ge 0 -and $n -lt $picks.Count) { Answer $picks[$n] }
})

$win.Add_Loaded({
  if ($RenderTo) { return }
  $area = [System.Windows.SystemParameters]::WorkArea
  $win.Left = $area.Right - $win.ActualWidth - 6
  $win.Top = $area.Bottom - $win.ActualHeight - 6
  if ([System.Windows.SystemParameters]::ClientAreaAnimation) {
    $fade = New-Object System.Windows.Media.Animation.DoubleAnimation(0, 1, [TimeSpan]::FromMilliseconds(200))
    $win.BeginAnimation([System.Windows.Window]::OpacityProperty, $fade)
  }
  if (-not $small) { [System.Media.SystemSounds]::Asterisk.Play() }
})

$seconds = if ($s.seconds) { [int]$s.seconds } elseif ($small) { 8 } else { 300 }
$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds($seconds)
$timer.Add_Tick({ $timer.Stop(); $win.Close() })
$timer.Start()
# Never closes under the pointer or a half-typed answer. It counts from the start again afterwards.
function Pace { if ($win.IsMouseOver -or $free.Text) { $timer.Stop() } else { $timer.Start() } }
$win.Add_MouseEnter({ Pace })
$win.Add_MouseLeave({ Pace })
$win.Add_Activated({ (Part 'Keys').Visibility = 'Visible' })
$win.Add_Deactivated({ (Part 'Keys').Visibility = 'Hidden' })

if ($RenderTo) {
  $win.Left = -5000; $win.Top = -5000; $win.Show()
  $win.UpdateLayout()
  $bmp = New-Object System.Windows.Media.Imaging.RenderTargetBitmap([int]($win.ActualWidth * 2), [int]($win.ActualHeight * 2), 192, 192, [System.Windows.Media.PixelFormats]::Pbgra32)
  $bmp.Render($win.Content)
  $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
  $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bmp))
  $fs = [System.IO.File]::Create($RenderTo); $enc.Save($fs); $fs.Close()
  $win.Close(); "rendered: $RenderTo"; return
}

[void]$win.ShowDialog()
$script:result
