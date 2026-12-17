import{test}from'node:test';
import assert from'node:assert/strict';
import{cleanNickname,readProfile,saveProfile,toggleFollowing,readFollowing,decodeAuthor,encodeAuthor}from'../identity.js';
import{parsePost,newPostUrl}from'../github.js';
import{journalWords,journalText}from'../journal-words.js';
import{translatedJournalWords}from'../journal-translations.js';
import{languages}from'../languages.js';
const storage=()=>{const data=new Map();return{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}};
test('observer identity and follow choices survive a reload',()=>{const db=storage(),p={...readProfile(db),nickname:'숲속 관찰자',anonymous:false};saveProfile(p,db);assert.deepEqual(readProfile(db),p);assert.deepEqual(toggleFollowing('DOHOON819',db),['dohoon819']);assert.deepEqual(readFollowing(db),['dohoon819']);assert.deepEqual(toggleFollowing('dohoon819',db),[])});
test('author metadata carries nickname but never replaces the authenticated channel owner',()=>{const profile={nickname:'소나무',anonymous:false},url=new URL(newPostUrl({title:'새싹',category:'Plants',group:'flowering',description:'관찰',instruction:'첨부',profile}));const p=parsePost({number:42,user:{login:'actual-owner'},body:url.searchParams.get('body')+'![plant](https://github.com/user-attachments/assets/test)'});assert.equal(p.author,'actual-owner');assert.equal(p.nickname,'소나무');assert.equal(p.anonymous,false)});
test('anonymous metadata omits nickname and malformed metadata falls back safely',()=>{const meta=encodeAuthor({nickname:'숨길 이름',anonymous:true},'12345678-1234-1234');assert.ok(!decodeURIComponent(meta).includes('숨길 이름'));assert.equal(decodeAuthor(meta).anonymous,true);assert.equal(decodeAuthor('<!-- nature-author:%broken -->'),null);assert.throws(()=>toggleFollowing('../invalid',storage()))});
test('journal controls have translated strings in every supported locale',()=>{for(const[locale]of languages){const words=journalWords[locale]||translatedJournalWords[locale];assert.ok(words,locale);for(const key of Object.keys(journalWords.en)){assert.ok(words[key],locale+': '+key);assert.equal(journalText(locale,key),words[key])}}});

test('nickname limits retain whole emoji and combining characters',()=>{
 assert.equal(cleanNickname('a'.repeat(28)+'👩🏽‍🔬'),'a'.repeat(28));
 assert.equal(cleanNickname('a'.repeat(23)+'👩🏽‍🔬'),'a'.repeat(23)+'👩🏽‍🔬');
 assert.equal(cleanNickname('a'.repeat(27)+'🇯🇵'),'a'.repeat(27));
 assert.equal(cleanNickname('a'.repeat(29)+'क़'),'a'.repeat(29));
 assert.equal(cleanNickname('  <숲> e\u0301  '),'숲 é');
 assert.equal(cleanNickname('숲\ud83d'),'숲');
 assert.equal(cleanNickname('\udc69숲'),'숲');
});
test('limited nicknames agree across profile, author metadata and saved public photos',async()=>{
 const {normalizeSaved}=await import('../library-store.js');const name='a'.repeat(28)+'👩🏽‍🔬',expected='a'.repeat(28),db=storage(),profile={...readProfile(db),nickname:name,anonymous:false};saveProfile(profile,db);assert.equal(readProfile(db).nickname,expected);assert.equal(decodeAuthor(encodeAuthor(profile)).nickname,expected);
 const post={id:1,title:'관찰',image:'https://github.com/user-attachments/assets/test',author:'observer',nickname:name,anonymous:false};assert.equal(normalizeSaved({key:'public:1',kind:'public',id:1,post,likedAt:1}).post.nickname,expected);
});
