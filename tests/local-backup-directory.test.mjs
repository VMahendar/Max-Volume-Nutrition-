import test from 'node:test';
import assert from 'node:assert/strict';
import {validPersistentBackupDirectory} from '../deploy/local-backups.mjs';
test('backup scheduler accepts the persistent mount itself as well as nested live storage',()=>{
 for(const p of ['/var/data','/var/data/','/var/data/live'])assert.equal(validPersistentBackupDirectory(p),true,p);
 for(const p of ['/var/data-other','/var/data/../tmp','var/data','/tmp',undefined])assert.equal(validPersistentBackupDirectory(p),false,String(p));
});
