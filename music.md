---
layout: page
title: Qué estoy escuchando
description: Estos son los álbumes que más he escuchado últimamente (vía ListenBrainz).
image: /assets/images/logo.png
tags: [music, música, most-listened, most-listened-albums, álbumes-más-escuchados, listenbrainz, last.fm]
permalink: /music/
---

<p class="text-center">{{ page.description }}</p>

<ul class="list-inline mb-2 text-center">
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="/music/crucial-tracks/">
          <i class="fa-solid fa-record-vinyl"></i> Crucial Tracks
        </a>
    </li>
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="/music/loved-tracks/">
          <i class="fa-solid fa-heart"></i> Canciones favoritas
        </a>
    </li>
</ul>

<ul class="list-inline mb-4 text-center">
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="{{ site.apple_music_url}}" target="_blank" rel="me noopener noreferrer">
          <i class="fa-brands fa-apple"></i> Mi perfil en Apple Music
        </a>
    </li>
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="{{ site.listenbrainz_url }}" target="_blank" rel="me noopener noreferrer">
          <i class="fa-solid fa-headphones"></i> Mi perfil en ListenBrainz
        </a>
    </li>
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="{{ site.lastfm_url}}" target="_blank" rel="me noopener noreferrer">
          <i class="fa-brands fa-lastfm"></i> Mi perfil en Last.fm
        </a>
    </li>
</ul>

<div class="row" id="lastfm-albums-grid"></div>
