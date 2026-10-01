export function chooseCsvText(): Promise<{ name: string; text: string }> {
  return new Promise((resolve, reject) => {
    wx.chooseMessageFile({ count: 1, type: 'file', extension: ['csv'],
      success(result) {
        const file = result.tempFiles[0];
        if (!file) { reject(new Error('没有选择 CSV 文件')); return; }
        wx.getFileSystemManager().readFile({ filePath: file.path, encoding: 'utf8',
          success(result) {
            if (typeof result.data !== 'string') { reject(new Error('CSV 文件读取结果不是 UTF-8 文本')); return; }
            resolve({ name: file.name, text: result.data });
          }, fail(error) { reject(new Error(`CSV 文件读取失败: ${error.errMsg}`)); }
        });
      }, fail(error) { reject(new Error(`文件选择未完成: ${error.errMsg}；可改用粘贴 CSV 或本机命令行校验`)); }
    });
  });
}
