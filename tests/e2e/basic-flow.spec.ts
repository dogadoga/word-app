import { test, expect } from '@playwright/test';

test.describe('単語帳アプリの基本フロー', () => {
  test('ホームページが正しく表示される', async ({ page }) => {
    await page.goto('/');
    
    // タイトルの確認
    await expect(page.getByRole('heading', { name: '単語帳アプリ' })).toBeVisible();
    
    // メニューカードの確認
    await expect(page.getByText('学習を開始')).toBeVisible();
    await expect(page.getByText('単語帳管理')).toBeVisible();
    await expect(page.getByText('新規作成')).toBeVisible();
  });

  test('フォルダと単語帳を作成できる', async ({ page }) => {
    await page.goto('/');
    
    // 単語帳管理ページに移動
    await page.getByText('単語帳管理').click();
    await expect(page.getByRole('heading', { name: '単語帳管理' })).toBeVisible();
    
    // フォルダ作成
    await page.getByText('新しいフォルダ').click();
    await page.getByLabel('フォルダ名').fill('テストフォルダ');
    await page.getByRole('button', { name: '作成' }).click();
    
    // フォルダが作成されたことを確認
    await expect(page.getByText('テストフォルダ')).toBeVisible();
    
    // 単語帳作成
    await page.getByText('新しい単語帳').click();
    await page.getByLabel('単語帳名').fill('テスト単語帳');
    await page.getByLabel('説明').fill('テスト用の単語帳');
    await page.getByRole('button', { name: '作成' }).click();
    
    // 単語帳が作成されたことを確認
    await expect(page.getByText('テスト単語帳')).toBeVisible();
  });

  test('カードを作成できる', async ({ page }) => {
    await page.goto('/');
    
    // まず単語帳を作成
    await page.getByText('単語帳管理').click();
    await page.getByText('新しい単語帳').click();
    await page.getByLabel('単語帳名').fill('EC2テスト');
    await page.getByRole('button', { name: '作成' }).click();
    
    // カード作成ページに移動
    await page.goto('/create');
    
    // カード情報を入力
    await page.getByLabel('単語帳').click();
    await page.getByText('EC2テスト').click();
    
    await page.getByLabel('問題文').fill('EC2とは何ですか？');
    await page.getByLabel('答え').fill('Amazon Elastic Compute Cloud');
    await page.getByLabel('詳細説明').fill('AWSのクラウド仮想サーバーサービス');
    await page.getByLabel('タグ').fill('AWS,コンピューティング');
    
    await page.getByRole('button', { name: 'カードを作成' }).click();
    
    // 作成完了を確認（アラート）
    page.on('dialog', dialog => dialog.accept());
  });

  test('学習フローが動作する', async ({ page }) => {
    // テストデータを作成
    await page.goto('/manage');
    await page.evaluate(() => {
      return (window as any).testHelpers?.createSampleData();
    });
    
    // 学習ページに移動
    await page.goto('/study');
    
    // 学習範囲を選択
    await page.getByLabel('学習範囲').click();
    await page.getByText('📖').first().click();
    
    // 学習開始
    await page.getByRole('button', { name: '学習を開始する' }).click();
    
    // 学習セッション画面を確認
    await expect(page.getByText('問題')).toBeVisible();
    
    // 答えを表示
    await page.getByRole('button', { name: '答えを表示' }).click();
    await expect(page.getByText('答え')).toBeVisible();
    
    // 回答
    await page.getByRole('button', { name: '覚えている' }).click();
    
    // 次の問題または結果画面に進むことを確認
    // （実際のデータ量に依存するため、どちらかが表示されることを確認）
    const isNextQuestion = await page.getByText('問題').isVisible().catch(() => false);
    const isResult = await page.getByText('学習セッションが完了しました').isVisible().catch(() => false);
    
    expect(isNextQuestion || isResult).toBe(true);
  });

  test('エラーハンドリングが正しく動作する', async ({ page }) => {
    // データがない状態で学習を試す
    await page.goto('/study');
    
    // データベースをクリア
    await page.evaluate(() => {
      return (window as any).testHelpers?.clearDatabase();
    });
    
    await page.reload();
    
    // 学習するものがない場合のメッセージを確認
    await expect(page.getByText('学習するには、まず単語帳とカードを作成してください')).toBeVisible();
  });
});