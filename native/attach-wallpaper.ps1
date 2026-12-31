param([Parameter(Mandatory=$true)][string]$Hwnd)

Add-Type -AssemblyName System.Windows.Forms

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class DesktopWallpaperNative {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll", SetLastError=true)]
  public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

  [DllImport("user32.dll", SetLastError=true)]
  public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr childAfter, string className, string windowName);

  [DllImport("user32.dll", SetLastError=true)]
  public static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

  [DllImport("user32.dll", CharSet=CharSet.Auto)]
  public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam, uint flags, uint timeout, out IntPtr result);

  [DllImport("user32.dll", SetLastError=true)]
  public static extern IntPtr SetParent(IntPtr hWndChild, IntPtr hWndNewParent);

  [DllImport("user32.dll", SetLastError=true)]
  public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@

try {
  $target = [IntPtr]::new([Int64]::Parse($Hwnd))
  $progman = [DesktopWallpaperNative]::FindWindow("Progman", $null)
  if ($progman -ne [IntPtr]::Zero) {
    $result = [IntPtr]::Zero
    [void][DesktopWallpaperNative]::SendMessageTimeout($progman, 0x052C, [IntPtr]::Zero, [IntPtr]::Zero, 0, 1000, [ref]$result)
  }

  $script:iconHost = [IntPtr]::Zero
  $callback = [DesktopWallpaperNative+EnumWindowsProc]{
    param([IntPtr]$top, [IntPtr]$unused)
    $view = [DesktopWallpaperNative]::FindWindowEx($top, [IntPtr]::Zero, "SHELLDLL_DefView", $null)
    if ($view -ne [IntPtr]::Zero) {
      $script:iconHost = $top
      return $false
    }
    return $true
  }
  [void][DesktopWallpaperNative]::EnumWindows($callback, [IntPtr]::Zero)

  if ($script:iconHost -eq [IntPtr]::Zero) { throw "Could not locate the Windows desktop icon host." }
  $worker = [DesktopWallpaperNative]::FindWindowEx($script:iconHost, [IntPtr]::Zero, "WorkerW", $null)
  if ($worker -eq [IntPtr]::Zero) { throw "Could not locate the desktop wallpaper layer." }

  [void][DesktopWallpaperNative]::SetParent($target, $worker)
  # SWP_NOACTIVATE | SWP_SHOWWINDOW | SWP_FRAMECHANGED
  [void][DesktopWallpaperNative]::SetWindowPos($target, [IntPtr]::Zero, 0, 0,
    [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Width,
    [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Height, 0x0010 -bor 0x0040 -bor 0x0020)
  [void][DesktopWallpaperNative]::ShowWindow($target, 5)
} catch {
  # Keep this helper quiet; the Electron app remains usable even if Windows
  # changes its desktop window hierarchy in a future update.
  exit 1
}
