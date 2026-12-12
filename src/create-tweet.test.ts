import * as api from './api';
import type { TwitterAuth } from './auth';
import { createTweet } from './tweets';

const auth = { isLoggedIn: async () => true } as unknown as TwitterAuth;

afterEach(() => jest.restoreAllMocks());

function mockCreateTweetRequest() {
  return jest.spyOn(api, 'requestApi').mockResolvedValue({
    success: true,
    value: {
      data: { create_tweet: { tweet_results: { result: { rest_id: '123' } } } },
    },
  });
}

test('publishes text using the current composer request format', async () => {
  const send = mockCreateTweetRequest();

  const tweet = await createTweet('Test post', auth);

  expect(tweet.id).toBe('123');
  expect(send).toHaveBeenCalledTimes(1);
  const [url, , method, , headers, , body] = send.mock.calls[0];
  expect(url).toBe('https://x.com/i/api/graphql/l4hk8uVGvR-a8kzQ4nOhPA/CreateTweet');
  expect(method).toBe('POST');
  expect(headers?.get('sec-fetch-site')).toBe('same-origin');
  expect(JSON.parse(String(body))).toEqual({
    queryId: 'l4hk8uVGvR-a8kzQ4nOhPA',
    variables: {
      tweet_text: 'Test post',
      media: { media_entities: [], possibly_sensitive: false },
      semantic_annotation_ids: [],
      disallowed_reply_options: null,
      semantic_annotation_options: { source: 'UniversalLink' },
    },
    features: expect.objectContaining({
      rweb_cashtags_composer_attachment_enabled: true,
      longform_notetweets_inline_media_enabled: false,
    }),
  });
});

test('preserves cashtag, media and reply variables', async () => {
  const send = mockCreateTweetRequest();

  await createTweet('Test reply', auth, {
    cashtagAttachments: [{ restId: 'asset' }],
    media: { mediaEntities: [{ mediaId: '456' }] },
    reply: { inReplyToTweetId: '789' },
  });

  const body = JSON.parse(String(send.mock.calls[0][6]));
  expect(body.variables).toMatchObject({
    semantic_annotation_options: { source: 'Htl' },
    cashtag_attachment_options: [{ rest_id: 'asset' }],
    media: { media_entities: [{ media_id: '456', tagged_user_ids: [] }] },
    reply: { in_reply_to_tweet_id: '789', exclude_reply_user_ids: [] },
  });
});
