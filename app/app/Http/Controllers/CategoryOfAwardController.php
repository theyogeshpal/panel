<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CategoryOfAwardController extends Controller
{

    public function index()
    {
        $category_of_awards = DB::table('category_of_awards')->orderBy('category_of_awards.id', 'DESC')->get();


        return view('award-master.category-of-award.index', compact('category_of_awards'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
           

        ]);

        DB::table('category_of_awards')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('award.master.category_of_award.index')->with('success', 'Category Of Award added successfully.');
    }
    public function edit($id)
    {

        $category_of_award = DB::table('category_of_awards')->where('id', $id)->first();


        return view('award-master.category-of-award.edit', compact('category_of_award'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('category_of_awards')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('award.master.category_of_award.index')->with('success', 'Category Of Award updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('category_of_awards')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('award.master.category_of_award.index')->with('success', 'Category Of Award deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('award.master.category_of_award.index')->with('error', 'Failed to delete Category Of Award.');
        }
    }


}
