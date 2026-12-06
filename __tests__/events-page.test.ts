import { eventsFromPage } from '@/services/woocommerce/events';

test('pairs event posters with their registration captions in page order', () => {
  const html = `
    <figure><a href="https://taai.net.au/register-first/"><img src="https://taai.net.au/first.jpg" /></a></figure>
    <p><a href="https://taai.net.au/register-first/">First &#8211; Event</a></p>
    <figure><img src="https://taai.net.au/second.jpg" /></figure>
    <figure><img src="https://taai.net.au/third.jpg" /></figure>
    <p><a href="https://forms.gle/example">Second Event</a></p>
    <p>Third Event</p>`;
  const events = eventsFromPage(html);
  expect(events.map(({ name, image, ticketUrl }) => ({ name, image, ticketUrl }))).toEqual([
    {
      name: 'First – Event',
      image: 'https://taai.net.au/first.jpg',
      ticketUrl: 'https://taai.net.au/register-first/',
    },
    {
      name: 'Second Event',
      image: 'https://taai.net.au/second.jpg',
      ticketUrl: 'https://forms.gle/example',
    },
    {
      name: 'Third Event',
      image: 'https://taai.net.au/third.jpg',
      ticketUrl: 'https://taai.net.au/events/',
    },
  ]);
});
