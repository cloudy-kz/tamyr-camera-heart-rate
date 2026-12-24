# Free heart rate widget for websites and clinics

Tamyr can run inside your site or on a tablet at the front desk. It is free, needs no account and has no scan limit. Video is processed on the visitor's device and never uploaded.

## On a website

Paste this where the widget should appear. Your site must use HTTPS.

```html
<iframe src="https://cloudy-kz.github.io/tamyr-camera-heart-rate/?mode=embed&lang=en" allow="camera; screen-wake-lock" title="Heart rate by camera" width="100%" height="680" style="border:0"></iframe>
```

| Setting | Values |
|---|---|
| `lang` | `en`, `ru`, `kk`; without it, the visitor's browser language |
| `theme` | `light` or `dark`; without it, the visitor's system theme |
| `send` | `1` adds a button that hands the result to your site |

The first visit downloads about 37 MB, which the browser then caches.

## Receiving the result

With `send=1`, the visitor sees a button with your site's address. Your page gets the number only after they press it. Pulse is health data, so say what you do with it.

```html
<script>
addEventListener('message', e => {
  if (e.origin !== 'https://cloudy-kz.github.io' || e.data?.type !== 'tamyr-result') return;
  console.log(e.data.bpm, e.data.measuredAt);
});
</script>
```

The message holds `bpm`, `spread`, `quality` (0 to 1) and `measuredAt`.

## On a shared tablet

Open this address full screen:

```
https://cloudy-kz.github.io/tamyr-camera-heart-rate/?mode=kiosk&lang=en
```

One tap opens the camera, and the scan starts once the light, face and stillness are fine. The result disappears after 30 seconds and is not saved. After the first visit it works offline.

## On your own server

Copy the [repository](https://github.com/cloudy-kz/tamyr-camera-heart-rate) to any HTTPS host. It is a static site under the MIT licence. Replace the address in the examples, including the one in the `e.origin` check.

Tamyr is not a medical device. See [how accurate it is](ACCURACY.md).
