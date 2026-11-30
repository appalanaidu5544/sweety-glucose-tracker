function Api($method, $path, $body = $null, $token = $null) {
  $headers = @{}
  if ($token) { $headers['Authorization'] = "Bearer $token" }
  $params = @{ Method = $method; Uri = "http://localhost:5000$path"; Headers = $headers; ContentType = 'application/json'; UseBasicParsing = $true }
  if ($body) { $params.Body = ($body | ConvertTo-Json) }
  try {
    $res = Invoke-WebRequest @params
    $status = [int]$res.StatusCode; $content = $res.Content
  } catch {
    $status = [int]$_.Exception.Response.StatusCode
    if ($_.ErrorDetails.Message) { $content = $_.ErrorDetails.Message }
    else { $content = (New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd() }
  }
  Write-Host "HTTP $status" -ForegroundColor Cyan
  $content
}