# Security

**Please report a vulnerability privately**, not in a public issue: on GitHub, open the **Security** tab and choose **Report a
vulnerability**. Say what you found, how to repeat it and which version you used (More → Software Update). Leave out your own addresses,
tokens and `data.db`.

Expect a first answer within two weeks. Fixes go into the latest version; older ones are not patched.

## What counts

The app is made for a trusted home network and has no accounts, so someone on that network using it without `APP_PASSWORD` is by
design. Reports are welcome about anything that lets:

- another website, or someone outside the network, control the app or read its data;
- anyone get past `APP_PASSWORD`, read the Home Assistant token, or reach files or commands on the server;
- anyone stop the server or fill its disk with little effort.

## What the app protects against, and what it doesn't

| | |
|---|---|
| Strangers on your network | Anyone who can open the app can use it, unless you set `APP_PASSWORD` (HTTP Basic: use it with HTTPS wherever others could listen in). |
| Other websites in your browser | Their requests are refused (`Origin` and `Sec-Fetch-Site` are checked), and so are names the app doesn't know (`ALLOWED_HOSTS`), which stops DNS rebinding. |
| The Home Assistant token | Never sent to the browser, and never used with a new address: it has to be typed again. It is **unencrypted** in `data.db`, which only its owner and group can read. |
| Code injected into the page | Text from fans and services is escaped, and the page's Content Security Policy only lets its own scripts run. |
| A backup file | Exported without the token, addresses or town. An imported one isn't trusted: every value is checked, sizes are limited, and it is stored completely or not at all. |
| The check for updates | Your server reads two public files of this repository, at one fixed address, once a day (**More → Software Update** turns it off). Nothing about your home is sent, and the app never downloads or installs anything itself. |
| Erasing | **More → Reset → Erase Everything** overwrites the database, so the token can't be read back out of `data.db`. Your own copies of the folder aren't touched. |
| Flooding | 600 requests a minute from one address, 60 for the heavy ones; 10 wrong passwords lock an address out for 5 minutes. |
| The app as a stepping stone | It talks to the addresses you give it: that is its job, so whoever may use the app can point it at other machines on your network. Searches are limited to private networks. |

The app serves plain HTTP. If you put it behind HTTPS, set `Strict-Transport-Security` there. `More → (fan) → All Reported Values` shows
your fan's own ID: leave it out of screenshots.
