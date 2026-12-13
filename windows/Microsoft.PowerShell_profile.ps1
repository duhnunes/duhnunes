# Alias
# Tip: a "# help: ..." comment right above a function becomes its description in `commands`.
Remove-Item alias:ls -ErrorAction SilentlyContinue
# help: Lists files with eza (icons + git status)
function ls {
    eza --color=always --long --git --no-filesize --icons=always --no-time --no-user --no-permissions @args
}
Remove-Item alias:cd -ErrorAction SilentlyContinue
# help: Navigates with zoxide (jumps to visited dirs: cd proj)
function cd {
    z @args
}
# help: Reloads Path and $PROFILE without closing the terminal
function refresh {
    # Recarrega as variáveis do Path
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

    # Recarega o perfil do PowerShell
    . $PROFILE
}

# help: Opens the Windows Recycle Bin
function trash {
  start shell:RecycleBinFolder
}

# Commands to Partitions
# help: Goes to B:\ and lists it
function b {
    Set-Location B:\
    ls
}
# help: Goes to your home folder and lists it
function c {
    Set-Location $HOME
    ls
}
# help: Goes to D:\ and lists it
function d {
    Set-Location D:\
    ls
}
# help: Goes to E:\ and lists it
function e {
    Set-Location E:\
    ls
}
# help: Goes to G:\ and lists it
function g {
    Set-Location G:\
    ls
}

# help: Shows this list of commands
function commands {
    # Parses $PROFILE itself and finds every function defined in it,
    # so the list never goes stale: add a function and it shows up here.
    $tokens = $null; $errors = $null
    $ast = [System.Management.Automation.Language.Parser]::ParseFile($PROFILE, [ref]$tokens, [ref]$errors)
    $lines = Get-Content $PROFILE

    $functions = $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $false) |
        ForEach-Object {
            # Looks for a "# help: ..." comment on the line right above the function
            $above = $lines[$_.Extent.StartLineNumber - 2]
            $desc = if ($above -match '^\s*#\s*help:\s*(.+)$') { $Matches[1] } else { '' }
            [PSCustomObject]@{ Name = $_.Name; Description = $desc }
        }

    # Things that are not profile functions (they come from tools and key bindings)
    $extras = @(
        [PSCustomObject]@{ Name = 'z <dir>';     Description = 'zoxide: jump to a directory by name' }
        [PSCustomObject]@{ Name = 'zi';          Description = 'zoxide: pick a directory from an interactive list (fzf)' }
        [PSCustomObject]@{ Name = 'Ctrl+T';      Description = 'fzf: find a file (with bat preview) and paste its path' }
        [PSCustomObject]@{ Name = 'Right Arrow'; Description = 'PSReadLine: accept the history suggestion' }
    )

    Write-Host "`n  Profile commands" -ForegroundColor Cyan
    foreach ($f in $functions) {
        Write-Host ("  {0,-12}" -f $f.Name) -ForegroundColor Yellow -NoNewline
        Write-Host $f.Description
    }
    Write-Host "`n  Tools and shortcuts" -ForegroundColor Cyan
    foreach ($x in $extras) {
        Write-Host ("  {0,-12}" -f $x.Name) -ForegroundColor Yellow -NoNewline
        Write-Host $x.Description
    }
    Write-Host ""
}


# Initialization
Invoke-Expression (&starship init powershell)
Invoke-Expression (& { (zoxide init powershell | Out-String)})

# PSREADLINE
# Habilita sugestões preditivas com base no histórico
Set-PSReadLineOption -PredictionSource History
Set-PSReadLineOption -PredictionViewStyle Inline

#FZF
$env:FZF_CTRL_T_OPTS = "--style full --walker-skip .git,/node_modules,target --preview 'bat -n --color=always {}' --bind 'ctrl-/:change-preview-window(down|hidden|)'"
# Define as opções do FZF para o atalho (mesmo que o FZF use essa variável internamente)
$env:FZF_CTRL_T_OPTS = "--style full --walker-skip .git,/node_modules,target --preview 'bat -n --color=always {}' --bind 'ctrl-/:change-preview-window(down|hidden|)'"

# Define o atalho Ctrl+t para chamar o FZF com preview usando bat
Set-PSReadLineKeyHandler -Chord "Ctrl+t" -ScriptBlock {
    $selection = fzf --preview "bat -n --color=always {}"
    if ($selection) {
        [Microsoft.PowerShell.PSConsoleReadLine]::Insert($selection)
    }
}
