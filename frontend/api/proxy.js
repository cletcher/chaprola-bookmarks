// Client-side API wrapper for Chaprola Bookmarks.
// Uses an origin-locked site key for /insert-record (anonymous-safe to
// embed; restricted to https://chaprola.org and the create + report
// endpoints). Delete goes through DELETEBOOKMARK.CS via /report under
// the trust model:
//   - act_ token in URL = publish-side ACL gate
//   - chp_user_ Bearer required (variant-4 platform gate, since the
//     program is published writable=true)
//   - PARAM.user_id auto-injected from the JWT sub
//   - DELETEBOOKMARK.CS WHERE bid EQ PARAM.bid AND user_id EQ PARAM.user_id
//     ensures only the owner can delete the named record.

const ChaprolaProxy = {
  API_BASE: 'https://api.chaprola.org',
  USERID: 'chaprola-bookmarks',
  PROJECT: 'bookmarks',
  SITE_KEY: 'site_5178ed5b97e37900b95d2d2ac47df3303ca8bc19c91343b8b27537e759565849',
  DELETE_TOKEN: 'act_a067a48b537e3636b12ce990fed888f2',

  async createBookmark({ title, link, note, labels, group, userId, added }) {
    var trimmedTitle = (title || '').trim();
    var trimmedLink = (link || '').trim();
    if (trimmedTitle.length < 2) throw new Error('Title required');
    if (!/^https?:\/\//i.test(trimmedLink)) throw new Error('Link must start with http:// or https://');
    if (!userId) throw new Error('user_id required (sign in to add bookmarks)');

    var bid = 'b' + Math.random().toString(36).slice(2, 9);

    var response = await fetch(this.API_BASE + '/insert-record', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + this.SITE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userid: this.USERID,
        project: this.PROJECT,
        file: 'BM',
        record: {
          bid: bid,
          title: trimmedTitle.substring(0, 100),
          link: trimmedLink.substring(0, 100),
          note: (note || '').trim().substring(0, 100),
          labels: (labels || '').trim().substring(0, 50),
          group: (group || '').trim().substring(0, 20),
          added: added || new Date().toISOString().slice(0, 10),
          user_id: userId.substring(0, 40)
        }
      })
    });

    if (!response.ok) {
      var err = await response.text();
      throw new Error('Insert failed: ' + err.slice(0, 200));
    }
    return { bid: bid };
  },

  async deleteBookmark(bid) {
    if (!window.chaprolaAuth || !window.chaprolaAuth.fetch) {
      throw new Error('Auth widget not loaded — refresh and try again');
    }
    var url = this.API_BASE + '/report?userid=' + this.USERID +
              '&project=' + this.PROJECT +
              '&name=DELETEBOOKMARK' +
              '&bid=' + encodeURIComponent(bid) +
              '&token=' + this.DELETE_TOKEN;
    var response = await window.chaprolaAuth.fetch(url);
    var text = await response.text();
    if (text.indexOf('status|ok') >= 0) return { ok: true };
    if (text.indexOf('status|not_found') >= 0) {
      throw new Error('Not found or not owned by you');
    }
    throw new Error('Delete failed: ' + text.slice(0, 200));
  }
};

window.ChaprolaProxy = ChaprolaProxy;
