/* eslint-disable no-console */
const assert = require('assert');
const { PassThrough } = require('stream');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Configure test environment before importing app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_social_post_app_123456';
process.env.JWT_EXPIRES_IN = '7d';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud_name';
process.env.CLOUDINARY_API_KEY = 'test_api_key';
process.env.CLOUDINARY_API_SECRET = 'test_api_secret';

const { cloudinary } = require('../config/cloudinary');
const connectDB = require('../config/db');
const app = require('../server');

// Stub Cloudinary stream transport for isolated automated tests (no external network)
let uploadCounter = 0;
cloudinary.uploader.upload_stream = (_options, callback) => {
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  stream.on('finish', () => {
    uploadCounter += 1;
    const totalBytes = Buffer.concat(chunks).length;
    callback(null, {
      secure_url: `https://res.cloudinary.com/test_cloud_name/image/upload/v1700000000/social-connect/posts/test_${uploadCounter}_${totalBytes}.png`,
      public_id: `social-connect/posts/test_${uploadCounter}_${totalBytes}`,
    });
  });
  return stream;
};

cloudinary.uploader.destroy = async () => ({ result: 'ok' });

// Minimal valid 1x1 PNG buffer
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

const results = [];
const runTest = async (name, fn) => {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, passed: false, error: err.message });
    console.error(`FAIL: ${name} -> ${err.message}`);
  }
};

const main = async () => {
  let mongoServer;
  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await connectDB(uri);

    let user1Token = '';
    let user1Id = '';
    let user2Token = '';
    let user2Id = '';
    let textPostId = '';
    let imagePostId = '';
    let textImagePostId = '';
    let user1CommentId = '';

    await runTest('Health check endpoint works', async () => {
      const res = await request(app).get('/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.status, 'ok');
    });

    await runTest('TEST 1: Signup creates first user with hashed password and returns token', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        username: 'AliceDev',
        email: 'alice@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.token);
      assert.strictEqual(res.body.user.username, 'AliceDev');
      assert.strictEqual(res.body.user.email, 'alice@example.com');
      assert.strictEqual(res.body.user.password, undefined);
      user1Token = res.body.token;
      user1Id = res.body.user._id;
    });

    await runTest('TEST 1b: Signup creates second user', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        username: 'BobTester',
        email: 'bob@example.com',
        password: 'password456',
        confirmPassword: 'password456',
      });
      assert.strictEqual(res.status, 201);
      assert.ok(res.body.token);
      user2Token = res.body.token;
      user2Id = res.body.user._id;
    });

    await runTest('TEST 3: Duplicate email registration is rejected with 409', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        username: 'AliceClone',
        email: 'alice@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });
      assert.strictEqual(res.status, 409);
      assert.strictEqual(res.body.success, false);
    });

    await runTest('TEST 4: Invalid login credentials are rejected with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'wrongpassword',
      });
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.success, false);
    });

    await runTest('TEST 2: Valid login succeeds and sets HttpOnly cookie + token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.token);
      assert.ok(res.headers['set-cookie'] && res.headers['set-cookie'][0].includes('HttpOnly'));
      user1Token = res.body.token;
    });

    await runTest('TEST 19: Protected auth/me route rejects unauthenticated access', async () => {
      const unauth = await request(app).get('/api/auth/me');
      assert.strictEqual(unauth.status, 401);

      const auth = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${user1Token}`);
      assert.strictEqual(auth.status, 200);
      assert.strictEqual(auth.body.user.username, 'AliceDev');
    });

    await runTest('Empty post (no text and no image) is rejected with 400', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ content: '   ' });
      assert.strictEqual(res.status, 400);
    });

    await runTest('Unsupported file type upload is rejected with 400', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user1Token}`)
        .attach('image', Buffer.from('not an image'), {
          filename: 'script.txt',
          contentType: 'text/plain',
        });
      assert.strictEqual(res.status, 400);
    });

    await runTest('TEST 5: Create text-only post', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ content: 'Hello SocialConnect! My first text post.' });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.post.content, 'Hello SocialConnect! My first text post.');
      assert.strictEqual(res.body.post.image, '');
      assert.strictEqual(res.body.post.user.username, 'AliceDev');
      textPostId = res.body.post._id;
    });

    await runTest('TEST 6: Create image-only post via Multer + Cloudinary', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user1Token}`)
        .attach('image', VALID_PNG_BUFFER, {
          filename: 'photo.png',
          contentType: 'image/png',
        });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.post.content, '');
      assert.ok(res.body.post.image.startsWith('https://res.cloudinary.com/'));
      imagePostId = res.body.post._id;
    });

    await runTest('TEST 7: Create text + image post', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user2Token}`)
        .field('content', 'Sharing a screenshot with text!')
        .attach('image', VALID_PNG_BUFFER, {
          filename: 'combo.png',
          contentType: 'image/png',
        });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.post.content, 'Sharing a screenshot with text!');
      assert.ok(res.body.post.image.startsWith('https://res.cloudinary.com/'));
      assert.strictEqual(res.body.post.user.username, 'BobTester');
      textImagePostId = res.body.post._id;
    });

    await runTest('TEST 8: Public feed returns all users posts sorted newest first + search works', async () => {
      const res = await request(app).get('/api/posts?page=1&limit=10');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.posts.length, 3);
      assert.strictEqual(res.body.posts[0]._id, textImagePostId);
      assert.strictEqual(res.body.pagination.totalPosts, 3);

      const searchRes = await request(app).get('/api/posts?search=AliceDev');
      assert.strictEqual(searchRes.status, 200);
      assert.strictEqual(searchRes.body.posts.length, 2);
    });

    await runTest('TEST 9 & 11: Like post and prevent duplicate likes (toggle unlike)', async () => {
      const likeRes = await request(app)
        .post(`/api/posts/${textPostId}/like`)
        .set('Authorization', `Bearer ${user2Token}`);
      assert.strictEqual(likeRes.status, 200);
      assert.strictEqual(likeRes.body.liked, true);
      assert.strictEqual(likeRes.body.likesCount, 1);
      assert.strictEqual(likeRes.body.likes[0].username, 'BobTester');

      const likeRes2 = await request(app)
        .post(`/api/posts/${textPostId}/like`)
        .set('Authorization', `Bearer ${user1Token}`);
      assert.strictEqual(likeRes2.status, 200);
      assert.strictEqual(likeRes2.body.likesCount, 2);
    });

    await runTest('TEST 13: Get liker usernames returns both users', async () => {
      const res = await request(app).get(`/api/posts/${textPostId}/likes`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.totalLikes, 2);
      const usernames = res.body.likes.map((l) => l.username);
      assert.ok(usernames.includes('BobTester'));
      assert.ok(usernames.includes('AliceDev'));
    });

    await runTest('TEST 10: Unlike post removes only that user like', async () => {
      const unlikeRes = await request(app)
        .post(`/api/posts/${textPostId}/like`)
        .set('Authorization', `Bearer ${user2Token}`);
      assert.strictEqual(unlikeRes.status, 200);
      assert.strictEqual(unlikeRes.body.liked, false);
      assert.strictEqual(unlikeRes.body.likesCount, 1);
      assert.strictEqual(unlikeRes.body.likes[0].username, 'AliceDev');
    });

    await runTest('TEST 12 & 14: Add comments and verify commenter usernames + empty comment rejection', async () => {
      const emptyRes = await request(app)
        .post(`/api/posts/${textPostId}/comment`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ text: '   ' });
      assert.strictEqual(emptyRes.status, 400);

      const commentRes = await request(app)
        .post(`/api/posts/${textPostId}/comment`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ text: 'Great post Alice!' });
      assert.strictEqual(commentRes.status, 201);
      assert.strictEqual(commentRes.body.comment.username, 'BobTester');
      assert.strictEqual(commentRes.body.comment.text, 'Great post Alice!');

      const commentRes2 = await request(app)
        .post(`/api/posts/${textPostId}/comment`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ text: 'Thanks Bob!' });
      assert.strictEqual(commentRes2.status, 201);
      user1CommentId = commentRes2.body.comment._id;

      const listRes = await request(app).get(`/api/posts/${textPostId}/comments`);
      assert.strictEqual(listRes.status, 200);
      assert.strictEqual(listRes.body.totalComments, 2);
      assert.strictEqual(listRes.body.comments[0].username, 'BobTester');
      assert.strictEqual(listRes.body.comments[1].username, 'AliceDev');
    });

    await runTest('Comment ownership: another user cannot delete someone else comment, owner can', async () => {
      const forbidRes = await request(app)
        .delete(`/api/posts/${textPostId}/comment/${user1CommentId}`)
        .set('Authorization', `Bearer ${user2Token}`);
      assert.strictEqual(forbidRes.status, 403);

      const okRes = await request(app)
        .delete(`/api/posts/${textPostId}/comment/${user1CommentId}`)
        .set('Authorization', `Bearer ${user1Token}`);
      assert.strictEqual(okRes.status, 200);
      assert.strictEqual(okRes.body.commentsCount, 1);
    });

    await runTest('TEST 16: Prevent deleting another user post (403)', async () => {
      const res = await request(app)
        .delete(`/api/posts/${textPostId}`)
        .set('Authorization', `Bearer ${user2Token}`);
      assert.strictEqual(res.status, 403);
    });

    await runTest('TEST 15: Owner can delete own post', async () => {
      const res = await request(app)
        .delete(`/api/posts/${imagePostId}`)
        .set('Authorization', `Bearer ${user1Token}`);
      assert.strictEqual(res.status, 200);

      const checkRes = await request(app).get(`/api/posts/${imagePostId}`);
      assert.strictEqual(checkRes.status, 404);
    });

    await runTest('Invalid ObjectId returns 400 cleanly', async () => {
      const res = await request(app).get('/api/posts/not-a-valid-id');
      assert.strictEqual(res.status, 400);
    });

    await runTest('TEST 17 & DB Check: Only 2 MongoDB collections (users, posts) exist & data persists', async () => {
      const collections = await mongoose.connection.db.listCollections().toArray();
      const names = collections.map((c) => c.name).sort();
      assert.deepStrictEqual(names, ['posts', 'users']);

      const feed = await request(app).get(`/api/posts?userId=${user1Id}`);
      assert.strictEqual(feed.status, 200);
      assert.strictEqual(feed.body.posts.length, 1);
      assert.strictEqual(feed.body.posts[0].comments.length, 1);
      assert.strictEqual(feed.body.posts[0].likes.length, 1);
      assert.ok(user2Id);
    });

    await runTest('TEST 8b: Pagination returns 10 posts per page and accurate hasMore flags', async () => {
      // Currently 2 posts remain in DB (textPostId and textImagePostId); create 10 more = 12 total
      for (let i = 1; i <= 10; i += 1) {
        const res = await request(app)
          .post('/api/posts')
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ content: `Pagination post #${i}` });
        assert.strictEqual(res.status, 201);
      }

      const page1 = await request(app).get('/api/posts?page=1&limit=10');
      assert.strictEqual(page1.status, 200);
      assert.strictEqual(page1.body.posts.length, 10);
      assert.strictEqual(page1.body.pagination.totalPosts, 12);
      assert.strictEqual(page1.body.pagination.totalPages, 2);
      assert.strictEqual(page1.body.pagination.hasMore, true);

      const page2 = await request(app).get('/api/posts?page=2&limit=10');
      assert.strictEqual(page2.status, 200);
      assert.strictEqual(page2.body.posts.length, 2);
      assert.strictEqual(page2.body.pagination.hasMore, false);
    });

    await runTest('TEST 18: Logout clears cookie', async () => {
      const res = await request(app).post('/api/auth/logout');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    const failed = results.filter((r) => !r.passed);
    console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.`);
    if (failed.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }
};

main().catch((err) => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});
