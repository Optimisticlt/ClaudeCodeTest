const axios = require('axios');
const cheerio = require('cheerio');

async function test() {
  try {
    const response = await axios.get('https://www.baidu.com', {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });

    const $ = cheerio.load(response.data);
    console.log('表单数量:', $('form').length);
    console.log('按钮数量:', $('button, input[type="button"], input[type="submit"]').length);
    console.log('链接数量:', $('a[href]').length);
    console.log('输入框数量:', $('input').length);

    // 打印第一个表单的详情
    const firstForm = $('form').first();
    if (firstForm.length > 0) {
      console.log('\n第一个表单:');
      console.log('- ID:', firstForm.attr('id'));
      console.log('- Action:', firstForm.attr('action'));
      console.log('- Method:', firstForm.attr('method'));
      console.log('- 字段数:', firstForm.find('input, textarea, select').length);
    }
  } catch (err) {
    console.error('错误:', err.message);
  }
}

test();
