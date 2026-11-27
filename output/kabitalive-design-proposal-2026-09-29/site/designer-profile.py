"""Dedicated design contributor profile; claim evidence lives in kb/research/people."""
body = '<link rel="stylesheet" href="assets/inner-artistic.css?v=2"><link rel="stylesheet" href="assets/author-artistic.css?v=1"><div class="inner-artistic author-clear">'
body += crumb('<a href="about.html">Our story</a> / Ahimanikya Satapathy')
body += '<section class="page-head"><div class="page-head-copy"><span class="eyebrow inner-artistic-label">'+author_artistic_mark('footer-send-poem')+'Creative Editor</span><h1>Ahimanikya Satapathy</h1><p>Making room for Odia voices.<br>Building places where culture can be shared.</p></div><figure class="editor-portrait author-portrait generated_portrait"><img src="assets/writers/ahimanikya-satapathy-earth-voice-v1.webp" alt="Artistic portrait of Ahimanikya Satapathy" width="600" height="600" decoding="async"></figure></section>'
body += '''<div class="author-reading-layout author-clear-reading has-books"><article class="prose editor-biography">
<section><h2>An Odia beginning.</h2>
<p>Ahimanikya’s involvement in the early Odia web grew through the Oriya Homepage, which he followed from September 1996. In January 1998, he joined its maintainer, Debasmita Misra, as co-host. Together they redesigned the site, releasing the new version in March 1998.</p>
<p>His Project Odisha essay, <em>When Odisha Became a Homepage</em>, revisits that collaboration through surviving emails and archived pages. The site later appeared through odiya.org, bringing poems, songs, children’s pages and community conversations to Odias across countries.</p></section>
<section><h2>An artist’s eye. A builder’s hands.</h2>
<p>A 2014 YourStory profile describes an upbringing in Bhubaneswar shaped by literature and his father’s printing press. Before his technology career, he explored painting and sculpture. A computer-science book discovered in a library opened another path.</p>
<p>The same profile follows his work at IIT Bombay, his move to the United States and his later return to India. It also recounts Bangalore Alpha Labs and Bootstrap at Breakfast—spaces for entrepreneurs to meet and learn. Art, software and bringing people together run through that story.</p></section>
<section><h2>A connection carried across places.</h2>
<p>In his account of this journey, Ahimanikya describes involvement in Odia community activities in India and the United States. His desire to contribute to Odia art and culture now takes shape through projects that make room for stories, creative work and shared knowledge.</p></section>
<section><h2>New spaces for a continuing purpose.</h2>
<p>He founded <a href="https://utkalproject.org/">Project Odisha</a> to help people discover Odisha’s people, places, culture and knowledge. Its collection brings research and local stories into a resource that can grow through contributions.</p>
<p>He also built <a href="https://poemwithoutborders.org/">A Poem Without Borders</a>, where his college-era Odia poem <em>I Am Free to Dream</em> is finding new expression through language adaptations, music and visual art, with invitations for others to contribute.</p>
<p>For Kabita Live, he is building the renewed website and its design system, shaping the typography, artistic icon direction and page treatments around the experience of reading. The poems and editorial identity remain the journal’s own.</p></section>
<section><h2>Room for the next writer.</h2>
<p>Looking ahead, he hopes to establish a literature fund to support writers and promote their work. It remains an aspiration: a way to turn his commitment to Odia literature into practical support for the people who keep it alive.</p></section>
</article><aside class="editor-book-shelf"><h2>Follow the thread.</h2><ul>
<li><a href="https://projectodisha.org/stories/when-odisha-became-a-homepage/">When Odisha Became a Homepage</a><span>Ahimanikya’s account of the Oriya Homepage and odiya.org · Project Odisha</span></li>
<li><a href="https://yourstory.com/2014/10/techie-tuesdays-ahimanikya-satapathy">The YourStory profile</a><span>Techie Tuesdays · Aditya Bhushan Dwivedi · 8 October 2014</span></li>
<li><a href="https://utkalproject.org/founder/">Project Odisha</a><span>The founder’s purpose and a growing collection about Odisha</span></li>
<li><a href="https://poemwithoutborders.org/">A Poem Without Borders</a><span>An Odia poem travelling through languages, music and art</span></li>
<li><a href="https://www.linkedin.com/in/ahimanikya/">Connect on LinkedIn</a><span>Professional profile</span></li>
</ul><a class="text-link" href="about.html#credits-ahimanikya">Profile sources</a></aside></div></div>'''
identity = next((w for w in writer_profiles if dedicated_routes.get(w['id']) == 'ahimanikya-satapathy.html'), None)
if identity and identity['works']:
    body += writer_work(identity, compact_profile=True)
page('ahimanikya-satapathy.html', 'Ahimanikya Satapathy', body, desc='Ahimanikya Satapathy, Creative Editor of Kabita Live. Art, technology and a continuing commitment to Odia culture.')
