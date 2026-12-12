import * as api from './api';
import type { TwitterAuth } from './auth';
import { getTweet } from './tweets';

const auth = {} as TwitterAuth;

afterEach(() => jest.restoreAllMocks());

test('finds the requested TweetDetail result outside the timeline entries', async () => {
  const id = '2131038292808540607';
  const send = jest.spyOn(api, 'requestApi').mockResolvedValue({
    success: true,
    value: {
      data: {
        threaded_conversation_with_injections_v2: {
          instructions: [],
          results: [
            { __typename: 'TweetUnavailable', rest_id: id },
            {
              __typename: 'TweetWithVisibilityResults',
              tweet: {
                __typename: 'Tweet',
                rest_id: id,
                legacy: {
                  full_text: 'Parent post',
                  in_reply_to_status_id_str: '456',
                },
              },
            },
          ],
        },
      },
    },
  });

  await expect(getTweet(id, auth)).resolves.toMatchObject({
    id,
    text: 'Parent post',
    inReplyToStatusId: '456',
    permanentUrl: `https://x.com/i/web/status/${id}`,
  });
  expect(send).toHaveBeenCalledTimes(1);
});
